import "server-only";

import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { EmailChallenge, EmailChallengePurpose, Prisma } from "@/generated/prisma/client";
import { sendTransactionalEmail } from "@/lib/email/transactional-email";
import { runSerializableTransaction } from "@/lib/prisma-transaction";

const challengeDuration = 30 * 60_000;
const codeDuration = 10 * 60_000;
const resendDelay = 60_000;
const maxAttempts = 5;
const maxSends = 5;

export class EmailChallengeError extends Error {}

type ChallengeTarget = {
    contextId: string;
    email: string;
    purpose: EmailChallengePurpose;
    userId?: string;
};

type PendingData = { name: string; passwordHash: string };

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
) {
    const { contextId, email, purpose } = target;
    const scope = { contextId, email, purpose };

    return runSerializableTransaction(async (tx) => {
        const now = new Date();
        const previous = await tx.emailChallenge.findUnique({
            where: { contextId_email_purpose: scope },
        });
        const active = previous && previous.expiresAt > now ? previous : null;
        if (options.resendId && active?.id !== options.resendId) {
            throw new EmailChallengeError("Esta solicitação expirou. Comece novamente.");
        }
        const replacesOwnRegistration =
            active && options.pending && active.id === options.replaceId;
        if (
            active &&
            !replacesOwnRegistration &&
            now.getTime() - active.lastSentAt.getTime() < resendDelay
        ) {
            throw new EmailChallengeError("Aguarde um minuto antes de pedir outro código.");
        }
        if (active && active.sendCount >= maxSends) {
            throw new EmailChallengeError("Limite de envios atingido. Tente mais tarde.");
        }

        const expiresAt = active?.expiresAt ?? new Date(now.getTime() + challengeDuration);
        const codeData = {
            codeNonce: randomUUID(),
            codeExpiresAt: new Date(Math.min(now.getTime() + codeDuration, expiresAt.getTime())),
            lastSentAt: now,
            attempts: 0,
            sendCount: (active?.sendCount ?? 0) + 1,
            verifiedAt: null,
        };

        if (active && options.resendId) {
            return tx.emailChallenge.update({ where: { id: active.id }, data: codeData });
        }
        if (previous) await tx.emailChallenge.delete({ where: { id: previous.id } });

        return tx.emailChallenge.create({
            data: {
                ...scope,
                ...codeData,
                expiresAt,
                userId: target.userId,
                pending: options.pending ? { create: options.pending } : undefined,
            },
        });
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

export async function sendEmailChallenge(challenge: EmailChallenge, useBrevo?: boolean) {
    try {
        const subjects: Partial<Record<EmailChallengePurpose, string>> = {
            ADMIN_DELETION: "Confirme a exclusão da conta de administrador do Sushi Store",
            PASSWORD_RESET: "Código para redefinir sua senha",
        };
        const subject = subjects[challenge.purpose] ?? "Confirme seu e-mail no Sushi Store";
        const body = `Seu código é ${getEmailCode(challenge)}. Use-o em até 10 minutos.`;
        await sendTransactionalEmail(challenge.email, subject, body, useBrevo);
    } catch (error) {
        // Só invalida a emissão que falhou, preservando um reenvio concorrente.
        const { prisma } = await import("@/lib/prisma");
        await prisma.emailChallenge.updateMany({
            where: { id: challenge.id, codeNonce: challenge.codeNonce },
            data: { codeExpiresAt: new Date(0) },
        });
        console.error(
            "Falha no envio do código transacional.",
            error instanceof Error ? error.message : "",
        );
        throw new EmailChallengeError("Não foi possível enviar o código. Tente novamente.");
    }
}

type Verification = { id: string; contextId: string; purpose: EmailChallengePurpose; code: string };

export async function verifyEmailChallenge<T>(
    { id, contextId, purpose, code }: Verification,
    onVerified: (tx: Prisma.TransactionClient, challenge: EmailChallenge) => Promise<T>,
) {
    const result = await runSerializableTransaction(async (tx) => {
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
