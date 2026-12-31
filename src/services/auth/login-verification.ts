import "server-only";

import type { EmailChallenge, Prisma } from "@/generated/prisma/client";
import { buildCustomerContextWhere, getCustomerContext } from "@/lib/auth/customer-context";
import {
    clearEmailChallengeCookie,
    readEmailChallengeCookie,
    setEmailChallengeCookie,
} from "@/lib/auth/email-challenge-cookie";
import { loginFlows } from "@/lib/auth/login-flow";
import type { LoginFlow } from "@/schemas/auth";
import {
    EmailChallengeError,
    getEmailChallenge,
    getEmailChallengeResendAt,
    getEmailCode,
    issueEmailChallenge,
    sendEmailChallenge,
    verifyEmailChallenge,
} from "@/services/auth/email-challenge";

const purpose = "LOGIN_VERIFICATION";
const expiredMessage = "A confirmação do login expirou. Entre com sua senha novamente.";

function loginCodeDetails(flow: LoginFlow, challenge: EmailChallenge) {
    return {
        email: challenge.email,
        resendAt: getEmailChallengeResendAt(challenge)?.toISOString(),
        demoCode:
            flow === "DEMO_CUSTOMER" && challenge.codeExpiresAt > new Date()
                ? getEmailCode(challenge)
                : undefined,
    };
}

export async function beginLoginVerification(
    flow: LoginFlow,
    user: { id: string; contextId: string; email: string; credentialsVersion: number },
) {
    const { type, login } = loginFlows[flow];
    const id = await readEmailChallengeCookie(type, purpose, flow);
    const current = id ? await getEmailChallenge({ id, contextId: user.contextId, purpose }) : null;
    if (
        current?.userId === user.id &&
        current.credentialsVersion === user.credentialsVersion &&
        current.codeExpiresAt > new Date()
    ) {
        return login + "/verificar";
    }

    const issue = await issueEmailChallenge({
        purpose,
        contextId: user.contextId,
        email: user.email,
        userId: user.id,
        credentialsVersion: user.credentialsVersion,
    });
    if (type === "STORE") await sendEmailChallenge(issue);
    await setEmailChallengeCookie(type, purpose, issue.challenge.id, flow);
    return login + "/verificar";
}

function findEligibleUser(
    db: Pick<Prisma.TransactionClient, "user">,
    challenge: EmailChallenge,
    role: "ADMIN" | "CUSTOMER",
    context: Prisma.DataContextWhereInput,
) {
    if (!challenge.userId || challenge.credentialsVersion === null) return null;

    return db.user.findUnique({
        where: {
            id_contextId: { id: challenge.userId, contextId: challenge.contextId },
            role,
            email: challenge.email,
            credentialsVersion: challenge.credentialsVersion,
            context,
            ...(role === "CUSTOMER" && {
                emailVerifiedAt: { not: null },
                loginVerificationEnabled: true,
            }),
        },
        select: { id: true, contextId: true, credentialsVersion: true },
    });
}

async function getPendingLogin(flow: LoginFlow, expectedContextId?: string) {
    const { type, role } = loginFlows[flow];
    const id = await readEmailChallengeCookie(type, purpose, flow);
    if (!id) return null;

    const context = await getCustomerContext(type, expectedContextId);
    if (!context) return null;

    const challenge = await getEmailChallenge({ id, contextId: context.contextId, purpose });
    if (!challenge) return null;

    const { prisma } = await import("@/lib/prisma");
    const where = buildCustomerContextWhere(context);
    const user = await findEligibleUser(prisma, challenge, role, where);
    return user ? { challenge, where, user } : null;
}

export async function getPendingLoginDetails(flow: LoginFlow) {
    const pending = await getPendingLogin(flow);
    if (!pending) return null;
    return {
        contextId: pending.challenge.contextId,
        ...loginCodeDetails(flow, pending.challenge),
    };
}

export async function resendLoginCode(flow: LoginFlow, contextId: string) {
    const pending = await getPendingLogin(flow, contextId);
    if (!pending) throw new EmailChallengeError(expiredMessage);

    const { challenge, user } = pending;
    const issue = await issueEmailChallenge(
        {
            contextId,
            email: challenge.email,
            purpose,
            userId: user.id,
            credentialsVersion: user.credentialsVersion,
        },
        { resendId: challenge.id },
    );
    if (loginFlows[flow].type === "STORE") await sendEmailChallenge(issue);
    return loginCodeDetails(flow, issue.challenge);
}

export async function confirmLoginCode(flow: LoginFlow, contextId: string, code: string) {
    const pending = await getPendingLogin(flow, contextId);
    if (!pending) throw new EmailChallengeError(expiredMessage);

    const { id } = pending.challenge;
    const { role, type } = loginFlows[flow];
    const user = await verifyEmailChallenge(
        { id, contextId, purpose, code },
        async (tx, challenge) => {
            const current = await findEligibleUser(tx, challenge, role, pending.where);
            if (!current) throw new EmailChallengeError(expiredMessage);
            await tx.emailChallenge.delete({ where: { id } });
            return current;
        },
    );
    await clearEmailChallengeCookie(type, purpose, flow);
    return user;
}
