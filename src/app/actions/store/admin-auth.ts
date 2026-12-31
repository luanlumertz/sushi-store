"use server";

import { adminSignOut } from "@/store-auth";
import { loginInputSchema, type LoginInput } from "@/schemas/auth";
import { EmailChallengeError } from "@/services/auth/email-challenge";
import { beginLoginVerification } from "@/services/auth/login-verification";
import { authenticateStoreAdmin } from "@/services/auth/store-admin";

export async function loginStoreAdminAction(
    data: LoginInput,
): Promise<{ success: true; confirmationPath: string } | { success: false; message: string }> {
    const input = loginInputSchema.safeParse(data);
    if (!input.success) {
        return { success: false, message: "Informe um e-mail e uma senha válidos." };
    }

    const admin = await authenticateStoreAdmin(input.data);
    if (!admin) {
        return {
            success: false,
            message: "Não foi possível entrar. Confira os dados ou tente novamente em 15 minutos.",
        };
    }

    try {
        const confirmationPath = await beginLoginVerification("STORE_ADMIN", admin);
        return { success: true, confirmationPath };
    } catch (error) {
        if (error instanceof EmailChallengeError) return { success: false, message: error.message };
        throw error;
    }
}

export async function logoutStoreAdminAction(): Promise<void> {
    await adminSignOut({ redirectTo: "/admin/login" });
}
