"use server";

import { AuthError } from "next-auth";
import z from "zod";
import { emailCodeSchema, loginFlowSchema, type LoginFlow } from "@/schemas/auth";
import { EmailChallengeError } from "@/services/auth/email-challenge";
import { confirmLoginCode, resendLoginCode } from "@/services/auth/login-verification";
import { openLoginSession } from "@/services/auth/open-login-session";

const targetSchema = z.object({ flow: loginFlowSchema, contextId: z.uuid() });

export async function submitLoginCodeAction(flow: LoginFlow, contextId: string, code: string) {
    const input = targetSchema
        .extend({ code: emailCodeSchema })
        .safeParse({ flow, contextId, code });
    if (!input.success) {
        return { ok: false, message: input.error.issues[0].message } as const;
    }

    try {
        const identity = await confirmLoginCode(
            input.data.flow,
            input.data.contextId,
            input.data.code,
        );
        await openLoginSession(input.data.flow, identity, "code");
        return { ok: true, value: undefined } as const;
    } catch (error) {
        if (error instanceof EmailChallengeError)
            return { ok: false, message: error.message } as const;
        if (error instanceof AuthError && error.type === "CredentialsSignin") {
            return { ok: false, message: "A conta mudou. Inicie o login novamente." } as const;
        }
        throw error;
    }
}

export async function resendLoginCodeAction(flow: LoginFlow, contextId: string) {
    const target = targetSchema.safeParse({ flow, contextId });
    if (!target.success)
        return { ok: false, message: "A confirmação do login expirou. Entre novamente." } as const;

    try {
        const value = await resendLoginCode(target.data.flow, target.data.contextId);
        return { ok: true, value } as const;
    } catch (error) {
        if (error instanceof EmailChallengeError)
            return { ok: false, message: error.message } as const;
        throw error;
    }
}
