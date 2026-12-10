"use server";

import z from "zod";
import { AuthError } from "next-auth";
import { auth, signIn, signOut } from "@/auth";
import {
    loginInputSchema,
    UpdateCustomerProfileInput,
    type LoginInput,
    type RegisterInput,
} from "@/schemas/auth";
import { registerDemoCustomer } from "@/services/customers/user";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { updateDemoCustomerProfile } from "@/services/customers/customer-profile";
import { revalidatePath } from "next/cache";

export async function registerDemoCustomerAction(
    expectedContextId: string,
    data: RegisterInput,
): Promise<{ id: string }> {
    return registerDemoCustomer(expectedContextId, data);
}

export async function loginDemoCustomerAction(
    expectedContextId: string,
    data: LoginInput,
): Promise<{ success: true } | { success: false; message: string }> {
    const contextId = z.uuid().safeParse(expectedContextId);
    const input = loginInputSchema.safeParse(data);

    if (!contextId.success || !input.success) {
        return {
            success: false,
            message: "Informe um e-mail e uma senha válidos.",
        };
    }

    try {
        await signIn("demo-customer", {
            contextId: contextId.data,
            email: input.data.email,
            password: input.data.password,
            redirect: false,
            redirectTo: "/demo",
        });

        // O novo cookie chega ao navegador na resposta; auth() ainda leria a requisição anterior.
        const demoSession = await getCurrentDemoSession();

        if (!demoSession || demoSession.contextId !== contextId.data) {
            return {
                success: false,
                message: "A demonstração mudou ou expirou. Atualize a página.",
            };
        }

        return { success: true };
    } catch (error) {
        if (error instanceof AuthError && error.type === "CredentialsSignin") {
            return {
                success: false,
                message: "E-mail ou senha inválidos.",
            };
        }

        throw error;
    }
}

export async function logoutDemoCustomerAction(expectedContextId: string): Promise<void> {
    const contextId = z.uuid().parse(expectedContextId);
    const demoSession = await getCurrentDemoSession();

    if (!demoSession || demoSession.contextId !== contextId) {
        throw new Error("A demonstração mudou. Atualize a página.");
    }

    const customerSession = await auth();

    if (
        customerSession &&
        (customerSession.user.contextId !== contextId || customerSession.user.role !== "CUSTOMER")
    ) {
        throw new Error("Esta conta não pertence à demonstração atual.");
    }

    await signOut({ redirectTo: "/demo" });
}

export async function updateDemoCustomerProfileAction(
    expectedContextId: string,
    expectedUserId: string,
    data: UpdateCustomerProfileInput,
): Promise<void> {
    await updateDemoCustomerProfile(expectedContextId, expectedUserId, data);

    revalidatePath("/demo");
    revalidatePath("/demo/conta");
}
