import "server-only";

import { STORE_CONTEXT_ID } from "@/data/store-context";
import type { Prisma, User } from "@/generated/prisma/client";
import { hashPassword } from "@/lib/auth/password";
import { registerInputSchema, type LoginInput } from "@/schemas/auth";
import { deleteAccountKeepingOrders } from "@/services/auth/delete-account";
import {
    EmailChallengeError,
    getEmailChallenge,
    issueEmailChallenge,
    sendEmailChallenge,
    verifyEmailChallenge,
} from "@/services/auth/email-challenge";
import { authenticateStoreUser } from "@/services/auth/store-user";

export class AdminProvisioningError extends Error {}

const purpose = "ADMIN_REGISTRATION";
const deletionPurpose = "ADMIN_DELETION";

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

async function findRemovableAdmin(
    db: Pick<Prisma.TransactionClient, "user">,
    identity: Pick<User, "id" | "email" | "credentialsVersion">,
) {
    const scope = { contextId: STORE_CONTEXT_ID, role: "ADMIN" as const };
    const admin = await db.user.findUnique({
        where: {
            id_contextId: { id: identity.id, contextId: scope.contextId },
            email: identity.email,
            role: scope.role,
            credentialsVersion: identity.credentialsVersion,
        },
        select: { id: true, contextId: true, email: true },
    });
    if (!admin) throw new AdminProvisioningError("A conta mudou. Comece a exclusão novamente.");

    const otherAdmin = await db.user.findFirst({
        where: { ...scope, id: { not: admin.id } },
        select: { id: true },
    });
    if (!otherAdmin) {
        throw new AdminProvisioningError(
            "Crie outro administrador antes de excluir o último administrador da Loja.",
        );
    }
    return admin;
}

async function confirmAdminPassword(input: LoginInput) {
    const admin = await authenticateStoreUser("ADMIN", input);
    if (!admin)
        throw new AdminProvisioningError(
            "Não foi possível confirmar a senha. Confira os dados ou tente mais tarde.",
        );
    return admin;
}

export async function beginStoreAdminDeletion(input: LoginInput, useBrevo: boolean) {
    const identity = await confirmAdminPassword(input);
    const { prisma } = await import("@/lib/prisma");
    const admin = await findRemovableAdmin(prisma, identity);
    const challenge = await issueEmailChallenge({
        contextId: admin.contextId,
        email: admin.email,
        purpose: deletionPurpose,
        userId: admin.id,
    });
    await sendEmailChallenge(challenge, useBrevo);
    return challenge.id;
}

export async function confirmStoreAdminDeletion(id: string, code: string, password: string) {
    const target = { id, contextId: STORE_CONTEXT_ID, purpose: deletionPurpose } as const;
    const pending = await getEmailChallenge(target);
    if (!pending?.userId) throw new EmailChallengeError("Este código expirou. Solicite outro.");

    const identity = await confirmAdminPassword({ email: pending.email, password });
    return verifyEmailChallenge({ ...target, code }, async (tx, challenge) => {
        if (challenge.userId !== identity.id)
            throw new EmailChallengeError("Solicitação inválida.");
        const admin = await findRemovableAdmin(tx, identity);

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
