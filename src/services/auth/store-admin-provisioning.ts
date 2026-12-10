import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { STORE_CONTEXT_ID } from "@/data/store-context";
import { hashPassword } from "@/lib/auth/password";
import { registerInputSchema } from "@/schemas/auth";

export class AdminProvisioningError extends Error {}

// Este serviço é utilizado pelo script local; não é uma Server Action.
export async function createStoreAdmin(input: unknown) {
    const data = registerInputSchema.parse(input);
    const { prisma } = await import("@/lib/prisma");

    const context = await prisma.dataContext.findUnique({
        where: { id_type: { id: STORE_CONTEXT_ID, type: "STORE" } },
        select: { id: true },
    });

    if (!context) {
        throw new AdminProvisioningError(
            "O contexto oficial da Loja não foi encontrado neste banco.",
        );
    }

    const existingUser = await prisma.user.findUnique({
        where: { contextId_email: { contextId: context.id, email: data.email } },
        select: { id: true },
    });

    if (existingUser) {
        throw new AdminProvisioningError(
            "Já existe uma conta com este e-mail na Loja. Nenhuma conta foi alterada.",
        );
    }

    const passwordHash = await hashPassword(data.password);

    try {
        return await prisma.user.create({
            data: {
                name: data.name,
                email: data.email,
                passwordHash,
                role: "ADMIN",
                context: { connect: { id_type: { id: STORE_CONTEXT_ID, type: "STORE" } } },
            },
            select: { id: true, name: true, email: true },
        });
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
            throw new AdminProvisioningError(
                "Já existe uma conta com este e-mail na Loja. Nenhuma conta foi alterada.",
            );
        }
        throw error;
    }
}
