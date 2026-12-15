import "server-only";

import { Prisma, type ContextType } from "@/generated/prisma/client";
import { buildCustomerContextWhere, getCustomerContext } from "@/lib/auth/customer-context";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { loginInputSchema, registerCustomerInputSchema } from "@/schemas/auth";
import { authenticateStoreUser } from "@/services/auth/store-user";

export async function registerCustomer(
    type: ContextType,
    data: unknown,
    expectedContextId: string,
) {
    const input = registerCustomerInputSchema.parse(data);
    const context = await getCustomerContext(type, expectedContextId);
    if (!context) throw new Error("O ambiente mudou. Atualize a página antes de cadastrar.");

    const passwordHash = await hashPassword(input.password);
    const { prisma } = await import("@/lib/prisma");

    try {
        return await prisma.user.create({
            data: {
                name: input.name,
                email: input.email,
                passwordHash,
                role: "CUSTOMER",
                context: {
                    connect: {
                        id_type: { id: context.contextId, type },
                        AND: [buildCustomerContextWhere(context)],
                    },
                },
            },
            select: { id: true },
        });
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
            throw new Error("Já existe uma conta com este e-mail neste ambiente.");
        }

        throw error;
    }
}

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
        select: { id: true, name: true, email: true, role: true, passwordHash: true },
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
        contextId: context.contextId,
    };
}
