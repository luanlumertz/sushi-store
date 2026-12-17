import "server-only";

import { decode, encode } from "next-auth/jwt";
import z from "zod";
import { buildCustomerContextWhere, getCustomerContext } from "@/lib/auth/customer-context";
import { loginFlows } from "@/lib/auth/login-flow";
import type { LoginFlow } from "@/schemas/auth";

const grantSchema = z.object({
    id: z.uuid(),
    contextId: z.uuid(),
    credentialsVersion: z.number().int().nonnegative(),
    method: z.enum(["password", "code", "renewal"]),
});

export type LoginGrant = z.infer<typeof grantSchema>;

function secret() {
    const value = process.env.AUTH_SECRET;
    if (!value) throw new Error("AUTH_SECRET não configurada.");
    return value;
}

// A autorização circula somente entre a ação do servidor e o provedor Auth.js.
export function createLoginGrant(flow: LoginFlow, token: LoginGrant) {
    return encode({ token, secret: secret(), salt: "sushi-login-" + flow, maxAge: 30 });
}

export async function authorizeLoginGrant(flow: LoginFlow, value: unknown) {
    if (typeof value !== "string" || value.length > 1024) return null;

    const raw = await decode({ token: value, secret: secret(), salt: "sushi-login-" + flow }).catch(
        () => null,
    );
    const result = grantSchema.safeParse(raw);
    if (!result.success) return null;

    const { id, contextId, credentialsVersion, method } = result.data;
    const { type, role } = loginFlows[flow];
    if (role === "ADMIN" && method !== "code") return null;

    const context = await getCustomerContext(type, contextId);
    if (!context) return null;

    const { prisma } = await import("@/lib/prisma");
    return prisma.user.findUnique({
        where: {
            id_contextId: { id, contextId },
            credentialsVersion,
            role,
            context: buildCustomerContextWhere(context),
            ...(role === "CUSTOMER" && {
                emailVerifiedAt: { not: null },
                ...(method === "password" && { loginVerificationEnabled: false }),
                ...(method === "code" && { loginVerificationEnabled: true }),
            }),
        },
        select: {
            id: true,
            contextId: true,
            role: true,
            credentialsVersion: true,
            name: true,
            email: true,
        },
    });
}
