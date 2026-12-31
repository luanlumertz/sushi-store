import "server-only";

import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { EmailChallenge, EmailChallengePurpose, Prisma } from "@/generated/prisma/client";
import { renderChallengeEmail } from "@/lib/email/account-email";
import { sendTransactionalEmail } from "@/lib/email/transactional-email";
import { runSerializableTransaction } from "@/lib/prisma-transaction";

const challengeDuration = 30 * 60_000;
const codeDuration = 10 * 60_000;
const resendDelay = 60_000;
const maxAttempts = 5;
const maxSends = 5;
const failedDelivery = new Date(0);

export class EmailChallengeError extends Error {}

type ChallengeTarget = {
    contextId: string;
    email: string;
    purpose: EmailChallengePurpose;
    userId?: string;
    credentialsVersion?: number;
};

type PendingData = { name: string; passwordHash: string };

type EmailChallengeIssue = {
    challenge: EmailChallenge;
    rollback: Prisma.EmailChallengeUpdateManyMutationInput;
};

function runEmailChallengeTransaction<T>(operation: (tx: Prisma.TransactionClient) => Promise<T>) {
    return runSerializableTransaction(operation, { maxWait: 5_000, retryOnStartTimeout: true });
}

function deliveryFailed(challenge: EmailChallenge) {
    return challenge.codeExpiresAt.getTime() === failedDelivery.getTime();
}

export function getEmailChallengeResendAt(challenge: EmailChallenge) {
    if (deliveryFailed(challenge)) return undefined;
    return new Date(challenge.lastSentAt.getTime() + resendDelay);
}

export function getEmailCode(challenge: Pick<EmailChallenge, "codeNonce">) {
    const secret = process.env.AUTH_SECRET;
    if (!secret) throw new Error("AUTH_SECRET não configurada.");
    const code =
        createHmac("sha256", secret)
            .update("email-code:" + challenge.codeNonce)
            .digest()
            .readUInt32BE(0) % 1_000_000;
    return String(code).padStart(6, "0");
}

export async function issueEmailChallenge(
    target: ChallengeTarget,
    options: { pending?: PendingData; resendId?: string; replaceId?: string } = {},
): Promise<EmailChallengeIssue> {
    const { contextId, email, purpose } = target;
    const scope = { contextId, email, purpose };

    return runEmailChallengeTransaction(async (tx) => {
        const now = new Date();
        const previous = await tx.emailChallenge.findUnique({
            where: { contextId_email_purpose: scope },
        });
        const active = previous && previous.expiresAt > now ? previous : null;
        if (options.resendId && active?.id !== options.resendId) {
            throw new EmailChallengeError("Esta solicitação expirou. Comece novamente.");
        }
        const replacesOwnChallenge =
            active &&
            active.id === options.replaceId &&
            (options.pending || purpose === "PASSWORD_RESET");
        const resendAt = active ? getEmailChallengeResendAt(active) : undefined;
        if (!replacesOwnChallenge && resendAt && now < resendAt) {
            throw new EmailChallengeError("Aguarde um minuto antes de pedir outro código.");
        }
        const previousSendCount = active?.sendCount ?? 0;
        // As emissões inválidas anteriores à correção ainda incluem a tentativa que falhou.
        const legacyFailure = active && deliveryFailed(active) && active.lastSentAt.getTime() !== 0;
        const sendCount = legacyFailure ? Math.max(0, previousSendCount - 1) : previousSendCount;
        if (sendCount >= maxSends) {
            throw new EmailChallengeError("Limite de envios atingido. Tente mais tarde.");
        }

        const expiresAt = active?.expiresAt ?? new Date(now.getTime() + challengeDuration);
        const codeData = {
            codeNonce: randomUUID(),
            codeExpiresAt: new Date(Math.min(now.getTime() + codeDuration, expiresAt.getTime())),
            lastSentAt: now,
            attempts: 0,
            sendCount: sendCount + 1,
            verifiedAt: null,
        };
        const failedCode = {
            codeExpiresAt: failedDelivery,
            lastSentAt: failedDelivery,
            sendCount,
        };

        if (active && options.resendId) {
            const challenge = await tx.emailChallenge.update({
                where: { id: active.id },
                data: codeData,
            });
            return {
                challenge,
                rollback: deliveryFailed(active)
                    ? failedCode
                    : {
                          codeNonce: active.codeNonce,
                          codeExpiresAt: active.codeExpiresAt,
                          lastSentAt: active.lastSentAt,
                          attempts: active.attempts,
                          sendCount,
                          verifiedAt: active.verifiedAt,
                      },
            };
        }
        if (previous) await tx.emailChallenge.delete({ where: { id: previous.id } });

        const challenge = await tx.emailChallenge.create({
            data: {
                ...scope,
                ...codeData,
                expiresAt,
                userId: target.userId,
                credentialsVersion: target.credentialsVersion,
                pending: options.pending ? { create: options.pending } : undefined,
            },
        });
        return { challenge, rollback: failedCode };
    });
}

export async function getEmailChallenge(identity: {
    id: string;
    contextId: string;
    purpose: EmailChallengePurpose;
}) {
    const { prisma } = await import("@/lib/prisma");
    return prisma.emailChallenge.findUnique({
        where: { ...identity, expiresAt: { gt: new Date() } },
    });
}

export async function cleanupExpiredEmailChallenges() {
    const { prisma } = await import("@/lib/prisma");
    return prisma.emailChallenge.deleteMany({ where: { expiresAt: { lte: new Date() } } });
}

export async function sendEmailChallenge(
    { challenge, rollback }: EmailChallengeIssue,
    useBrevo?: boolean,
) {
    try {
        const message = renderChallengeEmail(challenge.purpose, getEmailCode(challenge));
        await sendTransactionalEmail(challenge.email, message, useBrevo);
    } catch (error) {
        console.error(
            "Falha no envio do código transacional.",
            error instanceof Error ? error.message : "",
        );
        // Restaura a emissão anterior sem sobrescrever uma solicitação mais recente.
        const { prisma } = await import("@/lib/prisma");
        await prisma.emailChallenge.updateMany({
            where: { id: challenge.id, codeNonce: challenge.codeNonce },
            data: rollback,
        });
        throw new EmailChallengeError("Não foi possível enviar o código. Tente novamente.");
    }
}

type Verification = { id: string; contextId: string; purpose: EmailChallengePurpose; code: string };

export async function verifyEmailChallenge<T>(
    { id, contextId, purpose, code }: Verification,
    onVerified: (tx: Prisma.TransactionClient, challenge: EmailChallenge) => Promise<T>,
) {
    const result = await runEmailChallengeTransaction(async (tx) => {
        const now = new Date();
        const challenge = await tx.emailChallenge.findUnique({ where: { id, contextId, purpose } });
        if (
            !challenge ||
            challenge.expiresAt <= now ||
            challenge.codeExpiresAt <= now ||
            challenge.verifiedAt
        ) {
            return { ok: false as const, message: "Este código expirou. Solicite outro." };
        }
        if (challenge.attempts >= maxAttempts) {
            return {
                ok: false as const,
                message: "Limite de tentativas atingido. Solicite outro código.",
            };
        }

        const value = Buffer.from(code);
        const expected = Buffer.from(getEmailCode(challenge));
        if (value.length !== expected.length || !timingSafeEqual(value, expected)) {
            await tx.emailChallenge.update({ where: { id }, data: { attempts: { increment: 1 } } });
            return { ok: false as const, message: "Código incorreto. Confira e tente novamente." };
        }
        return { ok: true as const, data: await onVerified(tx, challenge) };
    });

    if (!result.ok) throw new EmailChallengeError(result.message);
    return result.data;
}
