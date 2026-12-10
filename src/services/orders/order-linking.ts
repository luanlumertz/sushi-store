import "server-only";

import { runSerializableTransaction } from "@/lib/prisma-transaction";

import { Prisma } from "@/generated/prisma/client";
import {
    buildDemoOrderAccessWhere,
    getDemoOrderAccess,
    type DemoOrderAccess,
} from "@/services/access/demo-order-access";
import { linkDemoOrdersInputSchema } from "@/schemas/order";
import { activeOrderStatuses } from "@/rules/order-status";

function buildLinkableOrdersWhere(
    access: DemoOrderAccess,
    now = new Date(),
): Prisma.OrderWhereInput {
    if (!access.userId || !access.guestSessionId) {
        return { id: { in: [] } };
    }

    return {
        userId: null,
        guestSessionId: access.guestSessionId,
        status: { in: [...activeOrderStatuses] },
        context: {
            users: { some: { id: access.userId, role: "CUSTOMER" } },
        },
        AND: [buildDemoOrderAccessWhere(access, now)],
    };
}

export async function getLinkableDemoOrders(contextId: string, userId: string) {
    const access = await getDemoOrderAccess(contextId);

    if (!access || access.userId !== userId) {
        return [];
    }

    const { prisma } = await import("@/lib/prisma");

    return prisma.order.findMany({
        where: buildLinkableOrdersWhere(access),
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: {
            id: true,
            version: true,
            status: true,
            paymentStatus: true,
            totalInCents: true,
            updatedAt: true,
        },
    });
}

export async function linkDemoOrdersToCustomer(input: unknown): Promise<{ linked: number }> {
    const data = linkDemoOrdersInputSchema.parse(input);
    const access = await getDemoOrderAccess(data.contextId);

    if (!access || access.userId !== data.userId || !access.guestSessionId) {
        throw new Error("A conta ou a sessão de visitante mudou. Atualize a página.");
    }

    return await runSerializableTransaction(async (tx) => {
        const result = await tx.order.updateMany({
            where: {
                AND: [
                    buildLinkableOrdersWhere(access),
                    {
                        OR: data.orders.map((order) => ({
                            id: order.id,
                            version: order.expectedVersion,
                        })),
                    },
                ],
            },
            data: { userId: data.userId, version: { increment: 1 } },
        });

        // A seleção inteira deve continuar elegível; uma falha desfaz todos os vínculos.
        if (result.count !== data.orders.length) {
            throw new Error("Os pedidos mudaram. Atualize a lista antes de confirmar novamente.");
        }

        return { linked: result.count };
    });
}
