import "server-only";

import type { ContextType } from "@/generated/prisma/client";
import { buildCustomerContextWhere, getCustomerContext } from "@/lib/auth/customer-context";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { loginInputSchema } from "@/schemas/auth";
import { authenticateStoreUser } from "@/services/auth/store-user";

export async function authenticateCustomer(
    type: ContextType,
    data: unknown,
    expectedContextId?: string,
) {
    if (type === "STORE") return authenticateStoreUser("CUSTOMER", data);

    const input = loginInputSchema.safeParse(data);
    if (!input.success || !expectedContextId) return null;
    const context = await getCustomerContext(type, expectedContextId);
    if (!context || context.type !== "DEMO") return null;

    const { prisma } = await import("@/lib/prisma");
    const user = await prisma.user.findUnique({
        where: {
            contextId_email: { contextId: context.contextId, email: input.data.email },
            role: "CUSTOMER",
            context: buildCustomerContextWhere(context),
        },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            passwordHash: true,
            emailVerifiedAt: true,
            credentialsVersion: true,
            loginVerificationEnabled: true,
        },
    });

    if (!user) {
        await hashPassword(input.data.password);
        return null;
    }

    if (!(await verifyPassword(input.data.password, user.passwordHash))) return null;

    const currentContext = await getCustomerContext("DEMO", context.contextId);
    if (currentContext?.type !== "DEMO" || currentContext.demoSessionId !== context.demoSessionId) {
        return null;
    }

    return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        emailVerifiedAt: user.emailVerifiedAt,
        credentialsVersion: user.credentialsVersion,
        loginVerificationEnabled: user.loginVerificationEnabled,
        contextId: context.contextId,
    };
}
