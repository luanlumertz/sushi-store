import "server-only";

import z from "zod";
import { auth } from "@/auth";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { updateCustomerProfileInputSchema } from "@/schemas/auth";

export async function updateDemoCustomerProfile(
    expectedContextId: string,
    expectedUserId: string,
    data: unknown,
): Promise<void> {
    const contextId = z.uuid().parse(expectedContextId);
    const userId = z.uuid().parse(expectedUserId);
    const input = updateCustomerProfileInputSchema.parse(data);

    const customerSession = await auth();
    const demoSession = await getCurrentDemoSession();

    if (
        !customerSession ||
        !demoSession ||
        demoSession.contextId !== contextId ||
        customerSession.user.contextId !== contextId ||
        customerSession.user.id !== userId ||
        customerSession.user.role !== "CUSTOMER"
    ) {
        throw new Error("A conta ou a demonstração mudou. Atualize a página antes de salvar.");
    }

    const { prisma } = await import("@/lib/prisma");

    const result = await prisma.user.updateMany({
        where: {
            id: userId,
            contextId,
            role: "CUSTOMER",
            context: {
                type: "DEMO",
                demoSession: {
                    is: {
                        id: demoSession.id,
                        expiresAt: { gt: new Date() },
                    },
                },
            },
        },
        data: {
            name: input.name,
        },
    });

    if (result.count !== 1) {
        throw new Error("Não foi possível atualizar esta conta.");
    }
}
