"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import z from "zod";
import { signOut } from "@/auth";
import type { ContextType } from "@/generated/prisma/client";
import { getCustomerContext } from "@/lib/auth/customer-context";
import { customerLoginFlow } from "@/lib/auth/login-flow";
import {
    changeCustomerPasswordInputSchema,
    loginInputSchema,
    type LoginInput,
    type UpdateCustomerProfileInput,
} from "@/schemas/auth";
import { changeCustomerPassword } from "@/services/customers/customer-password";
import { updateCustomerProfile } from "@/services/customers/customer-profile";
import { deleteCustomerAccount } from "@/services/customers/delete-customer-account";
import {
    resumeDemoRegistration,
    startExistingCustomerConfirmation,
} from "@/services/customers/customer-email";
import {
    readEmailChallengeCookie,
    setEmailChallengeCookie,
} from "@/lib/auth/email-challenge-cookie";
import { EmailChallengeError, sendEmailChallenge } from "@/services/auth/email-challenge";
import { sendAccountNotification } from "@/services/auth/account-notification";
import { beginLoginVerification } from "@/services/auth/login-verification";
import { openLoginSession } from "@/services/auth/open-login-session";
import { authenticateCustomer } from "@/services/customers/user";
import { setCustomerLoginVerification } from "@/services/customers/customer-login-settings";
import { storeCustomerSignOut } from "@/store-customer-auth";

export async function loginCustomerAction(
    type: ContextType,
    expectedContextId: string,
    data: LoginInput,
): Promise<{ success: true; confirmationPath?: string } | { success: false; message: string }> {
    const contextId = z.uuid().safeParse(expectedContextId);
    const input = loginInputSchema.safeParse(data);
    if (!contextId.success || !input.success) {
        return { success: false, message: "Informe um e-mail e uma senha válidos." };
    }

    const changedMessage = "O ambiente mudou ou expirou. Atualize a página.";
    const context = await getCustomerContext(type, contextId.data);
    if (!context) return { success: false, message: changedMessage };

    const customer = await authenticateCustomer(type, input.data, context.contextId);
    if (!customer) {
        if (context.type === "DEMO") {
            const pending = await resumeDemoRegistration(
                context.contextId,
                input.data.email,
                input.data.password,
            );
            if (pending) {
                await setEmailChallengeCookie(type, "CUSTOMER_REGISTRATION", pending.id);
                return { success: true, confirmationPath: "/demo/cadastro" };
            }
        }
        return { success: false, message: "E-mail ou senha inválidos." };
    }

    try {
        if (!customer.emailVerifiedAt) {
            const purpose = "EMAIL_VERIFICATION";
            const previous = await readEmailChallengeCookie(type, purpose);
            const reservation = await startExistingCustomerConfirmation(
                context.contextId,
                customer.email,
                previous,
            );
            if (reservation.issued && type === "STORE") await sendEmailChallenge(reservation);
            await setEmailChallengeCookie(type, purpose, reservation.challenge.id);
            return {
                success: true,
                confirmationPath: type === "DEMO" ? "/demo/confirmar-email" : "/confirmar-email",
            };
        }

        const flow = customerLoginFlow(type);
        if (customer.loginVerificationEnabled) {
            const confirmationPath = await beginLoginVerification(flow, customer);
            return { success: true, confirmationPath };
        }

        await openLoginSession(flow, customer, "password");
        return { success: true };
    } catch (error) {
        if (error instanceof EmailChallengeError) return { success: false, message: error.message };
        throw error;
    }
}

export async function logoutCustomerAction(type: ContextType, expectedContextId: string) {
    const context = await getCustomerContext(type, z.uuid().parse(expectedContextId));
    if (!context) throw new Error("O ambiente mudou. Atualize a página.");

    if (context.type === "STORE") await storeCustomerSignOut({ redirectTo: "/" });
    else await signOut({ redirectTo: "/demo" });
}

export async function updateCustomerProfileAction(
    type: ContextType,
    contextId: string,
    userId: string,
    data: UpdateCustomerProfileInput,
) {
    await updateCustomerProfile(type, contextId, userId, data);
    revalidatePath(type === "STORE" ? "/conta" : "/demo/conta");
}

export async function setCustomerLoginVerificationAction(
    type: ContextType,
    contextId: string,
    userId: string,
    data: unknown,
) {
    const input = z
        .object({
            type: z.enum(["STORE", "DEMO"]),
            contextId: z.uuid(),
            userId: z.uuid(),
            data: z.object({ enabled: z.boolean(), password: loginInputSchema.shape.password }),
        })
        .safeParse({ type, contextId, userId, data });
    if (!input.success) return { ok: false, message: "Informe sua senha atual." } as const;

    const result = await setCustomerLoginVerification(
        input.data.type,
        { contextId: input.data.contextId, userId: input.data.userId },
        input.data.data.enabled,
        input.data.data.password,
    );
    if (result.ok) revalidatePath(type === "STORE" ? "/conta" : "/demo/conta");
    return result;
}

export async function changeCustomerPasswordAction(
    type: ContextType,
    contextId: string,
    userId: string,
    data: unknown,
) {
    const target = z
        .object({ contextId: z.uuid(), userId: z.uuid() })
        .safeParse({ contextId, userId });
    const input = changeCustomerPasswordInputSchema.safeParse(data);
    if (!target.success || !input.success)
        return { ok: false, message: "Confira os campos e tente novamente." } as const;

    const result = await changeCustomerPassword(type, target.data, input.data);
    if (!result.ok) return result;

    let sessionRenewed = false;
    try {
        await openLoginSession(customerLoginFlow(type), result.identity, "renewal");
        sessionRenewed = true;
    } catch {
        // A troca já foi salva. Se o cookie falhar, o cliente entra com a nova senha.
    }
    if (type === "STORE") {
        after(() =>
            sendAccountNotification(
                result.email,
                sessionRenewed ? "PASSWORD_CHANGED" : "PASSWORD_CHANGED_SIGNED_OUT",
            ),
        );
    }
    return { ok: true, sessionRenewed } as const;
}

export async function deleteCustomerAccountAction(
    type: ContextType,
    expectedContextId: string,
    expectedUserId: string,
) {
    const contextId = z.uuid().parse(expectedContextId);
    const userId = z.uuid().parse(expectedUserId);
    const deleted = await deleteCustomerAccount(type, contextId, userId);
    if (!deleted) return { ok: false };

    if (type === "STORE") {
        after(() => sendAccountNotification(deleted.email, "CUSTOMER_DELETED"));
        await storeCustomerSignOut({ redirect: false, redirectTo: "/" });
    } else {
        await signOut({ redirect: false, redirectTo: "/demo" });
    }

    return { ok: true };
}
