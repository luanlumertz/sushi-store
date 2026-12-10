import "server-only";

import { Prisma } from "@/generated/prisma/client";
import {
    buildAdminOrderWhere,
    getDemoAdminOrderScope,
    getStoreAdminOrderScope,
    type AdminOrderScope,
} from "@/services/access/admin-order-scope";
import type { AdminDashboardState } from "@/schemas/admin-dashboard";

async function readDashboard(scope: AdminOrderScope): Promise<AdminDashboardState> {
    const { prisma } = await import("@/lib/prisma");
    const where = buildAdminOrderWhere(scope);
    const groupedOrders = prisma.order.groupBy({
        by: ["status"],
        where,
        orderBy: { status: "asc" },
        _count: { _all: true },
    });

    // As duas contagens usam a mesma visão dos dados, mesmo se um pedido mudar durante a consulta.
    const [groups, pendingCancellationRequests] = await prisma.$transaction(
        [
            groupedOrders,
            prisma.orderCancellationRequest.count({
                where: { contextId: scope.contextId, status: "PENDING", order: where },
            }),
        ],
        { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );

    const counts = new Map(groups.map((group) => [group.status, group._count._all]));
    return {
        contextId: scope.contextId,
        totalOrders: groups.reduce((total, group) => total + group._count._all, 0),
        receivedOrders: counts.get("RECEIVED") ?? 0,
        preparingOrders: counts.get("PREPARING") ?? 0,
        completedOrders: (counts.get("DELIVERED") ?? 0) + (counts.get("PICKED_UP") ?? 0),
        pendingCancellationRequests,
    };
}

export async function getStoreAdminDashboard() {
    const scope = await getStoreAdminOrderScope();
    return scope ? readDashboard(scope) : null;
}

export async function getDemoAdminDashboard() {
    const scope = await getDemoAdminOrderScope();
    return scope ? readDashboard(scope) : null;
}
