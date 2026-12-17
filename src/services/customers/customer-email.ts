import "server-only";

import type { ContextType, EmailChallenge } from "@/generated/prisma/client";
import { getCustomerContext } from "@/lib/auth/customer-context";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
    EmailChallengeError,
    getEmailChallenge,
    getEmailChallengeResendAt,
    getEmailCode,
    issueEmailChallenge,
    verifyEmailChallenge,
} from "@/services/auth/email-challenge";
import type { RegisterCustomerInput } from "@/schemas/auth";

export type CustomerEmailPurpose =
    "CUSTOMER_REGISTRATION" | "EMAIL_VERIFICATION" | "PASSWORD_RESET";

export async function getCustomerEmailTarget(type: ContextType, expectedContextId: string) {
    const context = await getCustomerContext(type, expectedContextId);
    if (!context) throw new EmailChallengeError("O ambiente mudou ou expirou. Atualize a página.");
    return context;
}

export async function getCustomerEmailChallenge(
    type: ContextType,
    purpose: CustomerEmailPurpose,
    id?: string,
) {
    if (!id) return null;
    const context = await getCustomerContext(type);
    return context ? getEmailChallenge({ id, contextId: context.contextId, purpose }) : null;
}

export function customerEmailState(type: ContextType, challenge: EmailChallenge | null) {
    return {
        expiresAt: challenge?.expiresAt.toISOString(),
        resendAt: challenge ? getEmailChallengeResendAt(challenge)?.toISOString() : undefined,
        demoCode:
            type === "DEMO" &&
            challenge &&
            !challenge.verifiedAt &&
            challenge.codeExpiresAt > new Date()
                ? getEmailCode(challenge)
                : undefined,
    };
}

export function customerEmailConfirmationState(type: ContextType, challenge: EmailChallenge) {
    return { ...customerEmailState(type, challenge), email: challenge.email };
}

export type CustomerEmailConfirmationDetails = ReturnType<typeof customerEmailConfirmationState>;

export async function startCustomerRegistration(
    contextId: string,
    input: RegisterCustomerInput,
    currentId?: string,
) {
    const { prisma } = await import("@/lib/prisma");
    const scope = { contextId, email: input.email };
    const existing = await prisma.user.findUnique({
        where: { contextId_email: scope },
        select: { id: true },
    });
    if (existing) throw new EmailChallengeError("Já existe uma conta com este e-mail.");

    const purpose = "CUSTOMER_REGISTRATION";
    const current =
        currentId &&
        (await prisma.emailChallenge.findUnique({
            where: { id: currentId, ...scope, purpose, expiresAt: { gt: new Date() } },
            include: { pending: true },
        }));
    if (
        current &&
        current.pending?.name === input.name &&
        (await verifyPassword(input.password, current.pending.passwordHash))
    ) {
        if (current.codeExpiresAt > new Date())
            return { challenge: current, issued: false as const };
        const issue = await issueEmailChallenge({ ...scope, purpose }, { resendId: current.id });
        return { ...issue, issued: true as const };
    }

    const passwordHash = await hashPassword(input.password);
    const issue = await issueEmailChallenge(
        { ...scope, purpose },
        {
            pending: { name: input.name, passwordHash },
            replaceId: current ? current.id : undefined,
        },
    );
    return { ...issue, issued: true as const };
}

export async function resumeDemoRegistration(contextId: string, email: string, password: string) {
    const { prisma } = await import("@/lib/prisma");
    const pending = await prisma.emailChallenge.findUnique({
        where: {
            contextId_email_purpose: { contextId, email, purpose: "CUSTOMER_REGISTRATION" },
            expiresAt: { gt: new Date() },
        },
        include: { pending: true },
    });
    if (!pending?.pending || !(await verifyPassword(password, pending.pending.passwordHash))) {
        return null;
    }
    return pending;
}

export async function startExistingCustomerConfirmation(
    contextId: string,
    email: string,
    currentId?: string,
) {
    const { prisma } = await import("@/lib/prisma");
    const user = await prisma.user.findUnique({
        where: { contextId_email: { contextId, email }, role: "CUSTOMER", emailVerifiedAt: null },
        select: { id: true },
    });
    if (!user) throw new EmailChallengeError("Entre novamente para confirmar seu e-mail.");

    const purpose = "EMAIL_VERIFICATION";
    const current = currentId
        ? await getEmailChallenge({ id: currentId, contextId, purpose })
        : null;
    if (current?.userId === user.id && current.codeExpiresAt > new Date())
        return { challenge: current, issued: false as const };

    const issue = await issueEmailChallenge(
        { contextId, email, purpose, userId: user.id },
        { resendId: current?.userId === user.id ? current.id : undefined },
    );
    return { ...issue, issued: true as const };
}

export function confirmCustomerEmail(
    contextId: string,
    id: string,
    purpose: "CUSTOMER_REGISTRATION" | "EMAIL_VERIFICATION",
    code: string,
) {
    return verifyEmailChallenge({ contextId, id, purpose, code }, async (tx, challenge) => {
        if (purpose === "CUSTOMER_REGISTRATION") {
            const pending = await tx.pendingRegistration.findUniqueOrThrow({
                where: { challengeId: id },
            });
            const existing = await tx.user.findUnique({
                where: { contextId_email: { contextId, email: challenge.email } },
                select: { id: true },
            });
            if (existing) throw new EmailChallengeError("Já existe uma conta com este e-mail.");

            await tx.user.create({
                data: {
                    contextId,
                    email: challenge.email,
                    name: pending.name,
                    passwordHash: pending.passwordHash,
                    role: "CUSTOMER",
                    emailVerifiedAt: new Date(),
                },
            });
        } else {
            if (!challenge.userId) throw new EmailChallengeError("Solicitação inválida.");
            await tx.user.updateMany({
                where: {
                    id: challenge.userId,
                    contextId,
                    role: "CUSTOMER",
                    email: challenge.email,
                    emailVerifiedAt: null,
                },
                data: { emailVerifiedAt: new Date() },
            });
        }
        await tx.emailChallenge.delete({ where: { id } });
    });
}
