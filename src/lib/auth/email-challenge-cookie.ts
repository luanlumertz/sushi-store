import "server-only";

import { cookies } from "next/headers";
import z from "zod";
import type { ContextType, EmailChallengePurpose } from "@/generated/prisma/client";

function cookieName(type: ContextType, purpose: EmailChallengePurpose, scope?: string) {
    const name = `sushi-store-code-${type.toLowerCase()}-${purpose.toLowerCase()}`;
    return scope ? name + "-" + scope.toLowerCase() : name;
}

export async function readEmailChallengeCookie(
    type: ContextType,
    purpose: EmailChallengePurpose,
    scope?: string,
) {
    const jar = await cookies();
    const value = z.uuid().safeParse(jar.get(cookieName(type, purpose, scope))?.value);
    return value.success ? value.data : undefined;
}

export async function setEmailChallengeCookie(
    type: ContextType,
    purpose: EmailChallengePurpose,
    id: string,
    scope?: string,
) {
    const jar = await cookies();
    jar.set(cookieName(type, purpose, scope), id, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 30 * 60,
    });
}

export async function clearEmailChallengeCookie(
    type: ContextType,
    purpose: EmailChallengePurpose,
    scope?: string,
) {
    const jar = await cookies();
    jar.delete(cookieName(type, purpose, scope));
}
