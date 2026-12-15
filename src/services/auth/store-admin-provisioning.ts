import "server-only";

import { STORE_CONTEXT_ID } from "@/data/store-context";
import { hashPassword } from "@/lib/auth/password";
import { runSerializableTransaction } from "@/lib/prisma-transaction";
import { registerInputSchema } from "@/schemas/auth";
import { deleteAccountKeepingOrders } from "@/services/auth/delete-account";
import {
    issueEmailChallenge,
    sendEmailChallenge,
    verifyEmailChallenge,
} from "@/services/auth/email-challenge";

export class AdminProvisioningError extends Error {}

const purpose = "ADMIN_REGISTRATION";

export async function beginStoreAdmin(input: unknown, useBrevo: boolean) {
    const data = registerInputSchema.parse(input);
    const { prisma } = await import("@/lib/prisma");
    const context = await prisma.dataContext.findUnique({
        where: { id_type: { id: STORE_CONTEXT_ID, type: "STORE" } },
        select: { id: true },
    });
    if (!context)
        throw new AdminProvisioningError(
            "O contexto oficial da Loja não foi encontrado neste banco.",
        );

    const existing = await prisma.user.findUnique({
        where: { contextId_email: { contextId: context.id, email: data.email } },
    });
    if (existing) throw new AdminProvisioningError("Já existe uma conta com este e-mail na Loja.");

    const challenge = await issueEmailChallenge(
        { contextId: context.id, email: data.email, purpose },
        { pending: { name: data.name, passwordHash: await hashPassword(data.password) } },
    );
    await sendEmailChallenge(challenge, useBrevo);
    return challenge.id;
}

export function confirmStoreAdmin(id: string, code: string) {
    return verifyEmailChallenge(
        { id, contextId: STORE_CONTEXT_ID, purpose, code },
        async (tx, challenge) => {
            const pending = await tx.pendingRegistration.findUniqueOrThrow({
                where: { challengeId: id },
            });
            const existing = await tx.user.findUnique({
                where: { contextId_email: { contextId: STORE_CONTEXT_ID, email: challenge.email } },
            });
            if (existing)
                throw new AdminProvisioningError("Já existe uma conta com este e-mail na Loja.");

            const admin = await tx.user.create({
                data: {
                    contextId: STORE_CONTEXT_ID,
                    name: pending.name,
                    email: challenge.email,
                    passwordHash: pending.passwordHash,
                    role: "ADMIN",
                    emailVerifiedAt: new Date(),
                },
                select: { email: true },
            });
            await tx.emailChallenge.delete({ where: { id } });
            return admin;
        },
    );
}

export async function deleteStoreAdmin(email: string) {
    return runSerializableTransaction(async (tx) => {
        const scope = { contextId: STORE_CONTEXT_ID, role: "ADMIN" as const };
        const admin = await tx.user.findUnique({
            where: { contextId_email: { contextId: STORE_CONTEXT_ID, email }, role: scope.role },
            select: { id: true, contextId: true, email: true },
        });
        if (!admin) throw new AdminProvisioningError("Administrador da Loja não encontrado.");

        const otherAdmin = await tx.user.findFirst({
            where: { ...scope, id: { not: admin.id } },
            select: { id: true },
        });
        if (!otherAdmin) {
            throw new AdminProvisioningError(
                "Crie outro administrador antes de excluir o último administrador da Loja.",
            );
        }

        await deleteAccountKeepingOrders(tx, admin);
        await tx.emailChallenge.deleteMany({
            where: {
                contextId: admin.contextId,
                email: admin.email,
                purpose: "ADMIN_REGISTRATION",
            },
        });
        return admin.email;
    });
}
