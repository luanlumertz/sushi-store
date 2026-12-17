"use server";

import { revalidatePath } from "next/cache";
import { AuthError, CredentialsSignin } from "next-auth";
import z from "zod";
import { signIn, signOut } from "@/auth";
import type { ContextType } from "@/generated/prisma/client";
import { getCustomerContext } from "@/lib/auth/customer-context";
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
import { storeCustomerSignIn, storeCustomerSignOut } from "@/store-customer-auth";

async function signInCustomer(type: ContextType, contextId: string, input: LoginInput) {
    if (type === "STORE") {
        await storeCustomerSignIn("store-customer", {
            ...input,
            redirect: false,
            redirectTo: "/conta",
        });
        return;
    }

    await signIn("demo-customer", {
        ...input,
        contextId,
        redirect: false,
        redirectTo: "/demo",
    });
}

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

    try {
        await signInCustomer(type, context.contextId, input.data);
        if (context.type === "DEMO") {
            // O novo cookie chega na resposta; auth() ainda leria a requisição anterior.
            const current = await getCustomerContext("DEMO", context.contextId);
            if (current?.type !== "DEMO" || current.demoSessionId !== context.demoSessionId) {
                return { success: false, message: changedMessage };
            }
        }

        return { success: true };
    } catch (error) {
        if (error instanceof CredentialsSignin && error.code === "email_unverified") {
            try {
                const purpose = "EMAIL_VERIFICATION";
                const previous = await readEmailChallengeCookie(type, purpose);
                const reservation = await startExistingCustomerConfirmation(
                    context.contextId,
                    input.data.email,
                    previous,
                );
                if (reservation.issued && type === "STORE") await sendEmailChallenge(reservation);
                await setEmailChallengeCookie(type, purpose, reservation.challenge.id);
                return {
                    success: true,
                    confirmationPath:
                        type === "DEMO" ? "/demo/confirmar-email" : "/confirmar-email",
                };
            } catch (confirmationError) {
                if (confirmationError instanceof EmailChallengeError)
                    return { success: false, message: confirmationError.message };
                throw confirmationError;
            }
        }
        if (error instanceof AuthError && error.type === "CredentialsSignin") {
            if (type === "DEMO") {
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

    try {
        await signInCustomer(type, contextId, {
            email: result.email,
            password: input.data.password,
        });
        return { ok: true, sessionRenewed: true } as const;
    } catch {
        // A troca já foi salva. Se o cookie falhar, o cliente entra com a nova senha.
        return { ok: true, sessionRenewed: false } as const;
    }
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

    if (type === "STORE") await storeCustomerSignOut({ redirect: false, redirectTo: "/" });
    else await signOut({ redirect: false, redirectTo: "/demo" });

    return { ok: true };
}
