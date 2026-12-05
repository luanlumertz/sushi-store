"use server";

import z from "zod";
import { AuthError } from "next-auth";
import { auth, signIn } from "@/auth";
import { loginInputSchema, type LoginInput, type RegisterInput } from "@/schemas/auth";
import { registerDemoCustomer } from "@/services/user";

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

        const session = await auth();

        if (
            !session ||
            session.user.contextId !== contextId.data ||
            session.user.role !== "CUSTOMER"
        ) {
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
