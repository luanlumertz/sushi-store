import "server-only";

import { Prisma } from "@/generated/prisma/client";
import {
    buildAdminOrderWhere,
    getDemoAdminOrderScope,
    getStoreAdminOrderScope,
    type AdminOrderScope,
} from "@/services/access/admin-order-scope";
import type { AdminDashboardState } from "@/schemas/admin-dashboard";
import { adminOrderSummarySelect } from "@/services/orders/order-select";

async function readDashboard(scope: AdminOrderScope): Promise<AdminDashboardState> {
    const { prisma } = await import("@/lib/prisma");
    const where = buildAdminOrderWhere(scope);
    const pendingCancellationWhere = {
        contextId: scope.contextId,
        status: "PENDING",
        order: where,
    } satisfies Prisma.OrderCancellationRequestWhereInput;
    const groupedOrders = prisma.order.groupBy({
        by: ["status"],
        where,
        orderBy: { status: "asc" },
        _count: { _all: true },
    });

    // Os indicadores e a lista usam a mesma visão dos pedidos.
    const [
        groups,
        pendingCancellationRequests,
        recentPendingCancellations,
        recentOrders,
        paidSales,
    ] = await prisma.$transaction(
        [
            groupedOrders,
            prisma.orderCancellationRequest.count({
                where: pendingCancellationWhere,
            }),
            prisma.orderCancellationRequest.findMany({
                where: pendingCancellationWhere,
                orderBy: [{ createdAt: "desc" }, { id: "desc" }],
                take: 2,
                select: {
                    id: true,
                    createdAt: true,
                    order: {
                        select: { id: true, customerName: true, status: true, totalInCents: true },
                    },
                },
            }),
            prisma.order.findMany({
                where,
                select: adminOrderSummarySelect,
                orderBy: [{ createdAt: "desc" }, { id: "desc" }],
                take: 5,
            }),
            prisma.order.aggregate({
                where: { ...where, paymentStatus: "PAID" },
                _sum: { totalInCents: true },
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
        recentPendingCancellations: recentPendingCancellations.map((request) => ({
            ...request,
            createdAt: request.createdAt.toISOString(),
        })),
        paidSalesInCents: paidSales._sum.totalInCents ?? 0,
        recentOrders: recentOrders.map((order) => ({
            ...order,
            createdAt: order.createdAt.toISOString(),
        })),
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
