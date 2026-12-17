"use server";

import { after } from "next/server";
import { randomUUID } from "node:crypto";
import { sendAccountNotification } from "@/services/auth/account-notification";
import z from "zod";
import type { ContextType } from "@/generated/prisma/client";
import {
    clearEmailChallengeCookie,
    readEmailChallengeCookie,
    setEmailChallengeCookie,
} from "@/lib/auth/email-challenge-cookie";
import {
    emailCodeSchema,
    emailSchema,
    newPasswordInputSchema,
    registerCustomerInputSchema,
} from "@/schemas/auth";
import {
    EmailChallengeError,
    issueEmailChallenge,
    sendEmailChallenge,
} from "@/services/auth/email-challenge";
import {
    confirmCustomerEmail,
    customerEmailConfirmationState,
    customerEmailState,
    getCustomerEmailChallenge,
    getCustomerEmailTarget,
    startCustomerRegistration,
    type CustomerEmailPurpose,
} from "@/services/customers/customer-email";
import {
    authorizePasswordReset,
    resetCustomerPassword,
    startPasswordRecovery,
} from "@/services/customers/password-recovery";

async function runAction<T>(task: () => Promise<T>) {
    try {
        return { ok: true as const, value: await task() };
    } catch (error) {
        if (error instanceof EmailChallengeError)
            return { ok: false as const, message: error.message };
        throw error;
    }
}

export async function beginCustomerRegistrationAction(
    type: ContextType,
    contextId: string,
    data: unknown,
) {
    return runAction(async () => {
        await getCustomerEmailTarget(type, contextId);
        const input = registerCustomerInputSchema.parse(data);
        const purpose = "CUSTOMER_REGISTRATION";
        const current = await readEmailChallengeCookie(type, purpose);
        const reservation = await startCustomerRegistration(contextId, input, current);
        if (reservation.issued && type === "STORE") await sendEmailChallenge(reservation);
        await setEmailChallengeCookie(type, purpose, reservation.challenge.id);
        return customerEmailConfirmationState(type, reservation.challenge);
    });
}

export async function requestPasswordRecoveryAction(
    type: ContextType,
    contextId: string,
    email: unknown,
) {
    return runAction(async () => {
        await getCustomerEmailTarget(type, contextId);
        const normalizedEmail = emailSchema.parse(email);
        const purpose = "PASSWORD_RESET";
        const previous = await readEmailChallengeCookie(type, purpose);
        const reservation = await startPasswordRecovery(contextId, normalizedEmail, previous);
        await setEmailChallengeCookie(type, purpose, reservation?.challenge.id ?? randomUUID());
        if (type === "STORE" && reservation) {
            after(() => sendEmailChallenge(reservation).catch(() => undefined));
        }
        return customerEmailState(type, type === "DEMO" ? (reservation?.challenge ?? null) : null);
    });
}

export async function resendCustomerCodeAction(
    type: ContextType,
    contextId: string,
    purpose: CustomerEmailPurpose,
) {
    return runAction(async () => {
        await getCustomerEmailTarget(type, contextId);
        if (
            purpose !== "CUSTOMER_REGISTRATION" &&
            purpose !== "PASSWORD_RESET" &&
            purpose !== "EMAIL_VERIFICATION"
        ) {
            throw new EmailChallengeError("Solicitação inválida.");
        }
        const id = await readEmailChallengeCookie(type, purpose);
        const current = await getCustomerEmailChallenge(type, purpose, id);
        if (!current || current.contextId !== contextId) {
            if (purpose === "PASSWORD_RESET") return customerEmailState(type, null);
            throw new EmailChallengeError("Esta solicitação expirou. Comece novamente.");
        }

        try {
            const issue = await issueEmailChallenge(
                { contextId, email: current.email, purpose, userId: current.userId ?? undefined },
                { resendId: current.id },
            );
            if (type === "STORE") {
                if (purpose === "PASSWORD_RESET")
                    after(() => sendEmailChallenge(issue).catch(() => undefined));
                else await sendEmailChallenge(issue);
            }
            return customerEmailState(
                type,
                type === "STORE" && purpose === "PASSWORD_RESET" ? null : issue.challenge,
            );
        } catch (error) {
            if (purpose === "PASSWORD_RESET" && error instanceof EmailChallengeError) {
                return customerEmailState(type, type === "DEMO" ? current : null);
            }
            throw error;
        }
    });
}

export async function submitCustomerCodeAction(
    type: ContextType,
    contextId: string,
    purpose: CustomerEmailPurpose,
    input: unknown,
) {
    return runAction(async () => {
        await getCustomerEmailTarget(type, contextId);
        const code = emailCodeSchema.safeParse(input);
        if (!code.success) throw new EmailChallengeError(code.error.issues[0].message);
        const id = await readEmailChallengeCookie(type, purpose);

        if (purpose === "PASSWORD_RESET") {
            if (!id) throw new EmailChallengeError("Código inválido ou expirado.");
            try {
                const resetToken = await authorizePasswordReset(contextId, id, code.data);
                await setEmailChallengeCookie(type, purpose, id);
                return resetToken;
            } catch (error) {
                if (error instanceof EmailChallengeError)
                    throw new EmailChallengeError(
                        "Código inválido ou expirado. Confira ou solicite outro.",
                    );
                throw error;
            }
        }

        if ((purpose !== "CUSTOMER_REGISTRATION" && purpose !== "EMAIL_VERIFICATION") || !id) {
            throw new EmailChallengeError("Solicitação inválida ou expirada.");
        }
        await confirmCustomerEmail(contextId, id, purpose, code.data);
        await clearEmailChallengeCookie(type, purpose);
    });
}

export async function updateRecoveredPasswordAction(
    type: ContextType,
    contextId: string,
    resetToken: unknown,
    input: unknown,
) {
    return runAction(async () => {
        await getCustomerEmailTarget(type, contextId);
        const { password } = newPasswordInputSchema.parse(input);
        const purpose = "PASSWORD_RESET";
        const id = await readEmailChallengeCookie(type, purpose);
        const token = z
            .string()
            .regex(/^[A-Za-z0-9_-]{43}$/)
            .safeParse(resetToken);
        if (!id || !token.success)
            throw new EmailChallengeError("A autorização expirou. Solicite outro código.");
        const email = await resetCustomerPassword(contextId, id, token.data, password);
        if (type === "STORE") after(() => sendAccountNotification(email, "PASSWORD_RESET"));
        await clearEmailChallengeCookie(type, purpose);
    });
}
