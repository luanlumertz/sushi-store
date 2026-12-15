import "server-only";

import z from "zod";
import { getCurrentCustomer, getCustomerWhere } from "@/lib/auth/customer-session";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import type { ContextType, Prisma } from "@/generated/prisma/client";
import { activeOrderStatuses } from "@/rules/order-status";
import { buildDemoOrderAccessWhere, getDemoOrderAccess } from "@/services/access/demo-order-access";
import { activeOrdersQuerySchema, type OrderFilterValues } from "@/schemas/order";
import { orderDetailsSelect } from "@/services/orders/order-select";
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

export async function getCustomerOrders(
    type: ContextType,
    expectedContextId: string,
    expectedUserId: string,
    filters: OrderFilterValues = {},
) {
    const user = await getCustomerWhere(type, {
        contextId: expectedContextId,
        userId: expectedUserId,
    });
    if (!user) throw new Error("A conta mudou. Atualize a página.");

    const { prisma } = await import("@/lib/prisma");
    return prisma.order.findMany({
        where: {
            AND: [buildOrderFiltersWhere(filters)],
            contextId: user.contextId,
            userId: user.id,
            user: { is: user },
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: customerOrderListSelect,
    });
}

export async function getStoreCustomerOrder(orderId: string) {
    const id = z.uuid().safeParse(orderId);
    if (!id.success) return null;

    const customer = await getCurrentCustomer("STORE");
    if (!customer) return null;

    const { prisma } = await import("@/lib/prisma");
    return prisma.order.findUnique({
        where: {
            id_contextId: { id: id.data, contextId: customer.context.contextId },
            userId: customer.user.id,
            user: { is: { role: "CUSTOMER", context: { type: "STORE" } } },
        },
        select: orderDetailsSelect,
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
