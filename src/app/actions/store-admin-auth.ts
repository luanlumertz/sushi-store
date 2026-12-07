"use server";

import { AuthError } from "next-auth";
import { adminSignIn, adminSignOut } from "@/store-auth";
import { loginInputSchema, type LoginInput } from "@/schemas/auth";

export async function loginStoreAdminAction(
    data: LoginInput,
): Promise<{ success: true } | { success: false; message: string }> {
    const input = loginInputSchema.safeParse(data);
    if (!input.success) {
        return { success: false, message: "Informe um e-mail e uma senha válidos." };
    }

    try {
        await adminSignIn("store-admin", {
            email: input.data.email,
            password: input.data.password,
            redirect: false,
            redirectTo: "/admin",
        });
        return { success: true };
    } catch (error) {
        if (error instanceof AuthError && error.type === "CredentialsSignin") {
            return {
                success: false,
                message:
                    "Não foi possível entrar. Confira os dados ou tente novamente em 15 minutos.",
            };
        }
        throw error;
    }
}

export async function logoutStoreAdminAction(): Promise<void> {
    await adminSignOut({ redirectTo: "/admin/login" });
}
