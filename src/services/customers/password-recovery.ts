import "server-only";

import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { runSerializableTransaction } from "@/lib/prisma-transaction";
import {
    EmailChallengeError,
    getEmailChallenge,
    issueEmailChallenge,
    verifyEmailChallenge,
} from "@/services/auth/email-challenge";

const purpose = "PASSWORD_RESET";

export async function startPasswordRecovery(contextId: string, email: string, currentId?: string) {
    const current = currentId
        ? await getEmailChallenge({ id: currentId, contextId, purpose })
        : null;
    if (current?.email === email && !current.verifiedAt) {
        return { challenge: current, issued: false };
    }
    const { prisma } = await import("@/lib/prisma");
    const user = await prisma.user.findUnique({
        where: { contextId_email: { contextId, email }, role: "CUSTOMER" },
        select: { id: true },
    });
    if (!user) return null;

    try {
        const challenge = await issueEmailChallenge({ contextId, email, purpose, userId: user.id });
        return { challenge, issued: true };
    } catch (error) {
        if (error instanceof EmailChallengeError) return null;
        throw error;
    }
}

export function authorizePasswordReset(contextId: string, id: string, code: string) {
    return verifyEmailChallenge({ contextId, id, purpose, code }, async (tx) => {
        await tx.emailChallenge.update({
            where: { id },
            data: { verifiedAt: new Date(), expiresAt: new Date(Date.now() + 10 * 60_000) },
        });
    });
}

export async function resetCustomerPassword(contextId: string, id: string, password: string) {
    return runSerializableTransaction(async (tx) => {
        const challenge = await tx.emailChallenge.findUnique({
            where: {
                id,
                contextId,
                purpose,
                verifiedAt: { not: null },
                expiresAt: { gt: new Date() },
            },
        });
        if (!challenge?.userId)
            throw new EmailChallengeError("A autorização expirou. Solicite outro código.");

        const userWhere = {
            id: challenge.userId,
            contextId,
            email: challenge.email,
            role: "CUSTOMER" as const,
        };
        const user = await tx.user.findUnique({
            where: userWhere,
            select: { passwordHash: true },
        });
        if (!user) throw new EmailChallengeError("A autorização expirou. Solicite outro código.");
        if (await verifyPassword(password, user.passwordHash))
            throw new EmailChallengeError("Escolha uma senha diferente da atual.");

        const updated = await tx.user.updateMany({
            where: userWhere,
            data: {
                passwordHash: await hashPassword(password),
                credentialsVersion: { increment: 1 },
                failedLoginAttempts: 0,
                loginLockedUntil: null,
            },
        });
        if (!updated.count)
            throw new EmailChallengeError("A autorização expirou. Solicite outro código.");

        // A prova de acesso ao e-mail também confirma a conta de clientes existentes.
        await tx.user.updateMany({
            where: { id: challenge.userId, contextId, emailVerifiedAt: null },
            data: { emailVerifiedAt: new Date() },
        });
        await tx.emailChallenge.deleteMany({
            where: {
                contextId,
                userId: challenge.userId,
                purpose: { in: ["PASSWORD_RESET", "EMAIL_VERIFICATION"] },
            },
        });
    });
}
