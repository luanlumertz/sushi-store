import "server-only";

import type { ContextType } from "@/generated/prisma/client";
import { getCustomerWhere } from "@/lib/auth/customer-session";
import { updateCustomerProfileInputSchema } from "@/schemas/auth";

export async function updateCustomerProfile(
    type: ContextType,
    contextId: string,
    userId: string,
    data: unknown,
): Promise<void> {
    const input = updateCustomerProfileInputSchema.parse(data);
    const where = await getCustomerWhere(type, { contextId, userId });
    if (!where) throw new Error("A conta mudou. Atualize a página antes de salvar.");

    const { prisma } = await import("@/lib/prisma");
    const result = await prisma.user.updateMany({ where, data: { name: input.name } });
    if (result.count !== 1) throw new Error("Não foi possível atualizar esta conta.");
}
