import dotenv from "dotenv";
import z from "zod";
import {
    beginStoreAdmin,
    beginStoreAdminDeletion,
    confirmStoreAdmin,
    confirmStoreAdminDeletion,
    AdminProvisioningError,
} from "@/services/auth/store-admin-provisioning";

import { EmailChallengeError } from "@/services/auth/email-challenge";
import { sendAccountNotification } from "@/services/auth/account-notification";
import { emailCodeSchema, emailSchema, loginInputSchema } from "@/schemas/auth";

dotenv.config({ quiet: true });

async function main() {
    const connectionString = process.env.DATABASE_URL;

    if (!connectionString) throw new AdminProvisioningError("DATABASE_URL não configurada.");

    let target: URL;
    try {
        target = new URL(connectionString);
    } catch {
        throw new AdminProvisioningError("DATABASE_URL inválida.");
    }

    if (
        !["postgres:", "postgresql:"].includes(target.protocol) ||
        !target.hostname ||
        target.pathname.length <= 1
    ) {
        throw new AdminProvisioningError("Informe uma URL PostgreSQL com host e nome do banco.");
    }

    if (process.argv[2] === "--target" && process.argv.length === 3) {
        console.log(
            JSON.stringify({
                host: target.hostname,
                port: target.port || "5432",
                database: decodeURIComponent(target.pathname.slice(1)),
            }),
        );
        return;
    }

    const mode = process.argv[2];
    if (
        process.argv.length !== 3 ||
        (mode !== "--begin" &&
            mode !== "--confirm" &&
            mode !== "--begin-delete" &&
            mode !== "--confirm-delete") ||
        process.stdin.isTTY
    ) {
        throw new AdminProvisioningError(
            "Execute npm run admin:create ou npm run admin:delete para informar os dados.",
        );
    }

    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of process.stdin) {
        size += chunk.length;
        if (size > 16_384)
            throw new AdminProvisioningError("Os dados informados ultrapassam o limite permitido.");
        chunks.push(Buffer.from(chunk));
    }

    const { prisma } = await import("@/lib/prisma");
    const useBrevo = !["localhost", "127.0.0.1", "[::1]"].includes(target.hostname);
    try {
        const input: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        if (mode === "--begin" || mode === "--begin-delete") {
            if (useBrevo && !process.env.BREVO_API_KEY) {
                throw new AdminProvisioningError("Defina BREVO_API_KEY nesta sessão do terminal.");
            }

            if (mode === "--begin") {
                console.log(await beginStoreAdmin(input, useBrevo));
            } else {
                const { email, confirmation, password } = loginInputSchema
                    .extend({ confirmation: emailSchema })
                    .parse(input);
                if (email !== confirmation)
                    throw new AdminProvisioningError("Os e-mails informados não coincidem.");

                console.log(await beginStoreAdminDeletion({ email, password }, useBrevo));
            }
            return;
        }

        const verificationSchema = z.object({ id: z.uuid(), code: emailCodeSchema });
        if (mode === "--confirm") {
            const { id, code } = verificationSchema.parse(input);
            const admin = await confirmStoreAdmin(id, code);
            console.log("Administrador da Loja criado: " + admin.email);
        } else {
            const { id, code, password } = verificationSchema
                .extend({ password: loginInputSchema.shape.password })
                .parse(input);
            const removedEmail = await confirmStoreAdminDeletion(id, code, password);
            await sendAccountNotification(removedEmail, "ADMIN_DELETED", useBrevo);
            console.log("Administrador da Loja excluído: " + removedEmail);
        }
    } finally {
        await prisma.$disconnect();
    }
}

main().catch((error: unknown) => {
    if (error instanceof AdminProvisioningError || error instanceof EmailChallengeError)
        console.error(error.message);
    else if (error instanceof z.ZodError) {
        for (const issue of error.issues) console.error(issue.message);
    } else
        console.error(
            "Não foi possível concluir a operação. Confira a conexão, as migrations e os dados informados.",
        );
    process.exitCode = 1;
});
