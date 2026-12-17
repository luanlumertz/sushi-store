import "server-only";

import { verifyPassword } from "@/lib/auth/password";
import { generateSessionToken, hashSessionToken } from "@/lib/auth/session-token";
import { runSerializableTransaction } from "@/lib/prisma-transaction";
import {
    EmailChallengeError,
    getEmailChallenge,
    issueEmailChallenge,
    verifyEmailChallenge,
} from "@/services/auth/email-challenge";
import { saveCustomerPassword } from "@/services/customers/customer-password";

const purpose = "PASSWORD_RESET";

export async function startPasswordRecovery(contextId: string, email: string, currentId?: string) {
    const current = currentId
        ? await getEmailChallenge({ id: currentId, contextId, purpose })
        : null;
    if (current?.email === email && !current.verifiedAt && current.codeExpiresAt > new Date()) {
        return { challenge: current, issued: false as const };
    }
    const { prisma } = await import("@/lib/prisma");
    const user = await prisma.user.findUnique({
        where: { contextId_email: { contextId, email }, role: "CUSTOMER" },
        select: { id: true },
    });
    if (!user) return null;

    try {
        const issue = await issueEmailChallenge(
            { contextId, email, purpose, userId: user.id },
            { replaceId: current?.email === email && current.verifiedAt ? current.id : undefined },
        );
        return { ...issue, issued: true as const };
    } catch (error) {
        if (error instanceof EmailChallengeError) return null;
        throw error;
    }
}

export function authorizePasswordReset(contextId: string, id: string, code: string) {
    return verifyEmailChallenge({ contextId, id, purpose, code }, async (tx) => {
        // O código é consumido e a autorização passa a depender do token devolvido ao formulário.
        const resetToken = generateSessionToken();
        await tx.emailChallenge.update({
            where: { id },
            data: {
                codeNonce: hashSessionToken(resetToken),
                verifiedAt: new Date(),
                expiresAt: new Date(Date.now() + 10 * 60_000),
            },
        });
        return resetToken;
    });
}

export async function resetCustomerPassword(
    contextId: string,
    id: string,
    resetToken: string,
    password: string,
) {
    return runSerializableTransaction(async (tx) => {
        const challenge = await tx.emailChallenge.findUnique({
            where: {
                id,
                contextId,
                purpose,
                codeNonce: hashSessionToken(resetToken),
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

        if (!(await saveCustomerPassword(tx, userWhere, password)))
            throw new EmailChallengeError("A autorização expirou. Solicite outro código.");

        // A prova de acesso ao e-mail também confirma a conta de clientes existentes.
        await tx.user.updateMany({
            where: { id: challenge.userId, contextId, emailVerifiedAt: null },
            data: { emailVerifiedAt: new Date() },
        });
    });
}
