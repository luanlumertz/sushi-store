import "server-only";

import z from "zod";
import { auth } from "@/auth";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import type { Prisma } from "@/generated/prisma/client";
import { activeOrderStatuses } from "@/rules/order-status";
import { buildDemoOrderAccessWhere, getDemoOrderAccess } from "@/services/access/demo-order-access";
import { activeOrdersQuerySchema, type OrderFilterValues } from "@/schemas/order";
import { buildOrderFiltersWhere } from "@/services/orders/order-filters";

const customerOrderListSelect = {
    id: true,
    restaurantName: true,
    fulfillmentType: true,
    status: true,
    paymentStatus: true,
    totalInCents: true,
    createdAt: true,
    updatedAt: true,
    version: true,
} satisfies Prisma.OrderSelect;

export type CustomerOrderListItem = Prisma.OrderGetPayload<{
    select: typeof customerOrderListSelect;
}>;

export async function getDemoCustomerOrders(
    expectedContextId: string,
    expectedUserId: string,
    filters: OrderFilterValues = {},
) {
    const contextId = z.uuid().parse(expectedContextId);
    const userId = z.uuid().parse(expectedUserId);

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
        throw new Error("A conta ou a demonstração mudou. Atualize a página.");
    }

    const { prisma } = await import("@/lib/prisma");

    return prisma.order.findMany({
        where: {
            AND: [buildOrderFiltersWhere(filters)],
            contextId,
            userId,
            user: {
                is: {
                    role: "CUSTOMER",
                },
            },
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
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: customerOrderListSelect,
    });
}

export async function getDemoActiveOrders(
    expectedContextId: string,
    expectedUserId?: string,
    filters: OrderFilterValues = {},
) {
    const data = activeOrdersQuerySchema.parse({
        contextId: expectedContextId,
        userId: expectedUserId,
    });
    const demoSession = await getCurrentDemoSession();
    if (!demoSession || demoSession.contextId !== data.contextId) return null;

    const access = await getDemoOrderAccess(data.contextId);
    // Uma troca de conta deve atualizar a página, mesmo quando ambas as listas estão vazias.
    if ((access?.userId ?? null) !== (data.userId ?? null)) return null;
    if (!access) return [];

    const { prisma } = await import("@/lib/prisma");
    return prisma.order.findMany({
        where: {
            AND: [buildDemoOrderAccessWhere(access), buildOrderFiltersWhere(filters)],
            status: { in: [...activeOrderStatuses] },
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: customerOrderListSelect,
    });
}
