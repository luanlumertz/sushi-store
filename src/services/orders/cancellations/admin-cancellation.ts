import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import {
    buildAdminOrderWhere,
    getDemoAdminOrderScope,
    getStoreAdminOrderScope,
    type AdminOrderScope,
} from "@/services/access/admin-order-scope";
import {
    adminCancellationFiltersSchema,
    type AdminCancellationFilters,
    type CancellationListState,
} from "@/schemas/admin-cancellation";

const stateSelect = {
    id: true,
    status: true,
    updatedAt: true,
    order: { select: { version: true, updatedAt: true } },
    refunds: {
        orderBy: [{ attemptNumber: "desc" }, { id: "desc" }],
        take: 1,
        select: { id: true, status: true, updatedAt: true },
    },
} satisfies Prisma.OrderCancellationRequestSelect;

const listSelect = {
    ...stateSelect,
    orderId: true,
    reason: true,
    createdAt: true,
    decidedAt: true,
    order: {
        select: {
            ...stateSelect.order.select,
            id: true,
            customerName: true,
            status: true,
            paymentStatus: true,
            totalInCents: true,
        },
    },
    refunds: {
        ...stateSelect.refunds,
        select: {
            ...stateSelect.refunds.select,
            attemptNumber: true,
            amountInCents: true,
            processedAt: true,
        },
    },
} satisfies Prisma.OrderCancellationRequestSelect;

type StateRecord = Prisma.OrderCancellationRequestGetPayload<{ select: typeof stateSelect }>;
export type AdminCancellationListItem = Prisma.OrderCancellationRequestGetPayload<{
    select: typeof listSelect;
}>;

function cancellationWhere(
    scope: AdminOrderScope,
    input: AdminCancellationFilters,
): Prisma.OrderCancellationRequestWhereInput {
    const filters = adminCancellationFiltersSchema.parse(input);
    return {
        contextId: scope.contextId,
        status: filters.status,
        order: buildAdminOrderWhere(scope),
    };
}

export function buildCancellationListState(
    contextId: string,
    requests: StateRecord[],
): CancellationListState {
    return {
        contextId,
        requests: requests.map((request) => {
            const refund = request.refunds[0];
            return {
                id: request.id,
                status: request.status,
                updatedAt: request.updatedAt.toISOString(),
                orderVersion: request.order.version,
                orderUpdatedAt: request.order.updatedAt.toISOString(),
                refund: refund
                    ? {
                          id: refund.id,
                          status: refund.status,
                          updatedAt: refund.updatedAt.toISOString(),
                      }
                    : null,
            };
        }),
    };
}

async function readRequests(scope: AdminOrderScope, filters: AdminCancellationFilters) {
    const { prisma } = await import("@/lib/prisma");
    return prisma.orderCancellationRequest.findMany({
        where: cancellationWhere(scope, filters),
        select: listSelect,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
}

async function readRequestsState(scope: AdminOrderScope, filters: AdminCancellationFilters) {
    const { prisma } = await import("@/lib/prisma");
    const requests = await prisma.orderCancellationRequest.findMany({
        where: cancellationWhere(scope, filters),
        select: stateSelect,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
    return buildCancellationListState(scope.contextId, requests);
}

export async function getStoreAdminCancellationRequests(filters: AdminCancellationFilters = {}) {
    const scope = await getStoreAdminOrderScope();
    return scope ? readRequests(scope, filters) : null;
}

export async function getDemoAdminCancellationRequests(filters: AdminCancellationFilters = {}) {
    const scope = await getDemoAdminOrderScope();
    return scope ? readRequests(scope, filters) : null;
}

export async function getStoreAdminCancellationRequestsState(
    filters: AdminCancellationFilters = {},
) {
    const scope = await getStoreAdminOrderScope();
    return scope ? readRequestsState(scope, filters) : null;
}

export async function getDemoAdminCancellationRequestsState(
    filters: AdminCancellationFilters = {},
) {
    const scope = await getDemoAdminOrderScope();
    return scope ? readRequestsState(scope, filters) : null;
}
