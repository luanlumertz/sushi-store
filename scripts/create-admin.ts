import dotenv from "dotenv";
import z from "zod";
import { createStoreAdmin, AdminProvisioningError } from "@/services/auth/store-admin-provisioning";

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

    if (process.argv.length !== 2 || process.stdin.isTTY) {
        throw new AdminProvisioningError(
            "Execute npm run admin:create para informar os dados com segurança.",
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
    try {
        const admin = await createStoreAdmin(JSON.parse(Buffer.concat(chunks).toString("utf8")));
        console.log(`Administrador da Loja criado: ${admin.email}`);
    } finally {
        await prisma.$disconnect();
    }
}

main().catch((error: unknown) => {
    if (error instanceof AdminProvisioningError) console.error(error.message);
    else if (error instanceof z.ZodError) {
        for (const issue of error.issues) console.error(issue.message);
    } else
        console.error(
            "Não foi possível criar o administrador. Confira a conexão, as migrations e os dados informados.",
        );
    process.exitCode = 1;
});
