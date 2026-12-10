import "server-only";

import z from "zod";
import { Prisma } from "@/generated/prisma/client";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { loginInputSchema, registerInputSchema } from "@/schemas/auth";

export async function registerDemoCustomer(
    expectedContextId: string,
    data: unknown,
): Promise<{ id: string }> {
    const contextId = z.uuid().parse(expectedContextId);
    const input = registerInputSchema.parse(data);

    const session = await getCurrentDemoSession();

    if (!session) {
        throw new Error("Nenhuma sessão Demo válida encontrada.");
    }

    if (session.contextId !== contextId) {
        throw new Error("A demonstração mudou. Atualize a página antes de cadastrar.");
    }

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
                        id_type: {
                            id: contextId,
                            type: "DEMO",
                        },
                        demoSession: {
                            is: {
                                id: session.id,
                                expiresAt: { gt: new Date() },
                            },
                        },
                    },
                },
            },
            select: {
                id: true,
            },
        });
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
            throw new Error("Já existe uma conta com este e-mail nesta demonstração.");
        }

        throw error;
    }
}

export async function authenticateDemoCustomer(expectedContextId: string, data: unknown) {
    const contextId = z.uuid().safeParse(expectedContextId);
    const input = loginInputSchema.safeParse(data);

    if (!contextId.success || !input.success) {
        return null;
    }

    const session = await getCurrentDemoSession();

    if (!session || session.contextId !== contextId.data) {
        return null;
    }

    const { prisma } = await import("@/lib/prisma");

    const user = await prisma.user.findUnique({
        where: {
            contextId_email: {
                contextId: session.contextId,
                email: input.data.email,
            },
            role: "CUSTOMER",
            context: {
                type: "DEMO",
                demoSession: {
                    is: {
                        id: session.id,
                        expiresAt: { gt: new Date() },
                    },
                },
            },
        },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            passwordHash: true,
        },
    });

    if (!user) {
        await hashPassword(input.data.password);
        return null;
    }

    const validPassword = await verifyPassword(input.data.password, user.passwordHash);

    if (!validPassword) {
        return null;
    }

    const currentSession = await getCurrentDemoSession();

    if (
        !currentSession ||
        currentSession.id !== session.id ||
        currentSession.contextId !== session.contextId
    ) {
        return null;
    }

    return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        contextId: session.contextId,
    };
}
