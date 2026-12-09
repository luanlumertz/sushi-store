import "server-only";

import z from "zod";
import { Prisma, type DemoSimulationMode } from "@/generated/prisma/client";
import { STORE_CONTEXT_ID } from "@/data/store-context";
import { getCurrentDemoSession } from "@/lib/demo-session-cookie";
import { getCurrentStoreAdmin } from "@/lib/store-admin-session";
import { orderDetailsSelect } from "@/services/order-select";
import { getNextOrderStatus } from "@/lib/order-transitions";
import {
    adminOrderFiltersSchema,
    advanceOrderInputSchema,
    advanceStoreOrderInputSchema,
    type AdvanceOrderInput,
    type AdminOrderFilters,
} from "@/schemas/order";

type AdminOrderScope =
    | { type: "STORE"; contextId: string; adminId: string }
    | { type: "DEMO"; contextId: string; sessionId: string; simulationMode: DemoSimulationMode };

async function getDemoScope() {
    const session = await getCurrentDemoSession();
    return session
        ? {
              type: "DEMO" as const,
              contextId: session.contextId,
              sessionId: session.id,
              simulationMode: session.simulationMode,
          }
        : null;
}

async function getStoreScope(): Promise<AdminOrderScope | null> {
    const admin = await getCurrentStoreAdmin();
    return admin ? { type: "STORE", contextId: STORE_CONTEXT_ID, adminId: admin.id } : null;
}

function adminOrderWhere(scope: AdminOrderScope, manualOnly = false): Prisma.OrderWhereInput {
    return {
        contextId: scope.contextId,
        context:
            scope.type === "STORE"
                ? { type: "STORE", users: { some: { id: scope.adminId, role: "ADMIN" } } }
                : {
                      type: "DEMO",
                      demoSession: {
                          is: {
                              id: scope.sessionId,
                              expiresAt: { gt: new Date() },
                              ...(manualOnly ? { simulationMode: "MANUAL" as const } : {}),
                          },
                      },
                  },
    };
}

function orderByIdWhere(
    scope: AdminOrderScope,
    orderId: string,
): Prisma.OrderWhereUniqueInput | null {
    const id = z.uuid().safeParse(orderId);
    if (!id.success) return null;
    return {
        id_contextId: { id: id.data, contextId: scope.contextId },
        AND: [adminOrderWhere(scope)],
    };
}

const adminOrderListSelect = {
    id: true,
    customerName: true,
    fulfillmentType: true,
    status: true,
    paymentStatus: true,
    totalInCents: true,
    createdAt: true,
    version: true,
    updatedAt: true,
} satisfies Prisma.OrderSelect;

const orderStateSelect = {
    id: true,
    status: true,
    paymentStatus: true,
    version: true,
    updatedAt: true,
} satisfies Prisma.OrderSelect;

export type AdminOrderListItem = Prisma.OrderGetPayload<{ select: typeof adminOrderListSelect }>;

function adminOrdersWhere(
    scope: AdminOrderScope,
    input: AdminOrderFilters,
): Prisma.OrderWhereInput {
    const filters = adminOrderFiltersSchema.parse(input);
    const from = filters.dateFrom ? new Date(`${filters.dateFrom}T00:00:00-03:00`) : undefined;
    const until = filters.dateTo ? new Date(`${filters.dateTo}T00:00:00-03:00`) : undefined;

    // O limite exclusivo do dia seguinte inclui todo o dia final, sem perder frações de segundo.
    if (until) until.setUTCDate(until.getUTCDate() + 1);

    return {
        AND: [
            adminOrderWhere(scope),
            {
                status: filters.status,
                createdAt: from || until ? { gte: from, lt: until } : undefined,
            },
        ],
    };
}

async function readOrders(scope: AdminOrderScope, filters: AdminOrderFilters) {
    const { prisma } = await import("@/lib/prisma");
    return prisma.order.findMany({
        where: adminOrdersWhere(scope, filters),
        select: adminOrderListSelect,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
}

async function readOrder(scope: AdminOrderScope, orderId: string) {
    const where = orderByIdWhere(scope, orderId);
    if (!where) return null;
    const { prisma } = await import("@/lib/prisma");
    return prisma.order.findUnique({ where, select: orderDetailsSelect });
}

async function readOrdersState(scope: AdminOrderScope, filters: AdminOrderFilters) {
    const { prisma } = await import("@/lib/prisma");
    const orders = await prisma.order.findMany({
        where: adminOrdersWhere(scope, filters),
        select: orderStateSelect,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
    return {
        contextId: scope.contextId,
        orders: orders.map((order) => ({ ...order, updatedAt: order.updatedAt.toISOString() })),
    };
}

async function readOrderState(scope: AdminOrderScope, orderId: string) {
    const where = orderByIdWhere(scope, orderId);
    if (!where) return null;
    const { prisma } = await import("@/lib/prisma");
    const order = await prisma.order.findUnique({ where, select: orderStateSelect });
    return order ? { ...order, updatedAt: order.updatedAt.toISOString() } : null;
}

export async function getDemoAdminOrders(filters: AdminOrderFilters = {}) {
    const scope = await getDemoScope();
    if (!scope) throw new Error("Nenhuma sessão Demo válida encontrada.");
    return readOrders(scope, filters);
}

export async function getDemoAdminOrderById(orderId: string) {
    const scope = await getDemoScope();
    return scope ? readOrder(scope, orderId) : null;
}

export async function getDemoAdminOrdersState(filters: AdminOrderFilters = {}) {
    const scope = await getDemoScope();
    return scope ? readOrdersState(scope, filters) : null;
}

export async function getDemoAdminOrderState(orderId: string) {
    const scope = await getDemoScope();
    return scope ? readOrderState(scope, orderId) : null;
}

export async function getStoreAdminOrders(filters: AdminOrderFilters = {}) {
    const scope = await getStoreScope();
    return scope ? readOrders(scope, filters) : null;
}

export async function getStoreAdminOrderById(orderId: string) {
    const scope = await getStoreScope();
    return scope ? readOrder(scope, orderId) : null;
}

export async function getStoreAdminOrdersState(filters: AdminOrderFilters = {}) {
    const scope = await getStoreScope();
    return scope ? readOrdersState(scope, filters) : null;
}

export async function getStoreAdminOrderState(orderId: string) {
    const scope = await getStoreScope();
    return scope ? readOrderState(scope, orderId) : null;
}

async function applyOrderAdvance(
    tx: Prisma.TransactionClient,
    scope: AdminOrderScope,
    data: AdvanceOrderInput,
) {
    const order = await tx.order.findUnique({
        where: {
            id_contextId: { id: data.orderId, contextId: scope.contextId },
            version: data.expectedVersion,
            AND: [adminOrderWhere(scope, true)],
        },
        select: {
            id: true,
            contextId: true,
            version: true,
            status: true,
            paymentStatus: true,
            fulfillmentType: true,
            cancellationRequests: {
                where: { status: "PENDING" },
                take: 1,
                select: { id: true },
            },
        },
    });

    if (!order) {
        throw new Error("O pedido não foi encontrado ou mudou. Atualize os detalhes.");
    }

    if (order.cancellationRequests.length > 0) {
        throw new Error(
            "Existe uma solicitação de cancelamento pendente. Resolva-a antes de avançar o pedido.",
        );
    }

    const nextStatus = getNextOrderStatus(order);
    if (!nextStatus) {
        throw new Error("A situação atual do pedido não permite avançar.");
    }

    // A versão e as restrições são conferidas novamente na escrita; telas antigas não avançam duas vezes.
    return tx.order.update({
        where: {
            id_contextId: { id: order.id, contextId: scope.contextId },
            version: data.expectedVersion,
            status: order.status,
            paymentStatus: "PAID",
            fulfillmentType: order.fulfillmentType,
            cancellationRequests: { none: { status: "PENDING" } },
            AND: [adminOrderWhere(scope, true)],
        },
        data: {
            status: nextStatus,
            nextSimulationAt: null,
            version: { increment: 1 },
            statusHistory: {
                create: {
                    orderVersion: order.version + 1,
                    fromStatus: order.status,
                    toStatus: nextStatus,
                    source: "ADMIN",
                },
            },
        },
        select: {
            id: true,
            contextId: true,
            status: true,
            paymentStatus: true,
            version: true,
            updatedAt: true,
        },
    });
}

async function advanceOrder(scope: AdminOrderScope, data: AdvanceOrderInput) {
    const { prisma } = await import("@/lib/prisma");
    const maxAttempts = 3;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
            return await prisma.$transaction((tx) => applyOrderAdvance(tx, scope, data), {
                isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
            });
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === "P2034" &&
                attempt < maxAttempts - 1
            ) {
                continue;
            }
            throw error;
        }
    }

    throw new Error("Não foi possível avançar o pedido.");
}

export async function advanceDemoOrder(input: unknown) {
    const data = advanceOrderInputSchema.parse(input);
    const scope = await getDemoScope();
    if (!scope || scope.contextId !== data.contextId) {
        throw new Error("A sessão Demo é inválida ou foi alterada.");
    }
    if (scope.simulationMode !== "MANUAL") {
        throw new Error("Pause a simulação automática antes de avançar o pedido manualmente.");
    }
    return advanceOrder(scope, data);
}

export async function advanceStoreOrder(input: unknown) {
    const data = advanceStoreOrderInputSchema.parse(input);
    const scope = await getStoreScope();
    if (!scope) throw new Error("Acesso administrativo necessário.");
    return advanceOrder(scope, { ...data, contextId: scope.contextId });
}
