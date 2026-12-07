import "server-only";

import z from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { STORE_CONTEXT_ID } from "@/data/store-context";
import { getCurrentDemoSession } from "@/lib/demo-session-cookie";
import { getCurrentStoreAdmin } from "@/lib/store-admin-session";
import { orderDetailsSelect } from "@/services/order-select";

type AdminOrderScope =
    | { type: "STORE"; contextId: string; adminId: string }
    | { type: "DEMO"; contextId: string; sessionId: string };

async function getDemoScope(): Promise<AdminOrderScope | null> {
    const session = await getCurrentDemoSession();
    return session ? { type: "DEMO", contextId: session.contextId, sessionId: session.id } : null;
}

async function getStoreScope(): Promise<AdminOrderScope | null> {
    const admin = await getCurrentStoreAdmin();
    return admin ? { type: "STORE", contextId: STORE_CONTEXT_ID, adminId: admin.id } : null;
}

function adminOrderWhere(scope: AdminOrderScope): Prisma.OrderWhereInput {
    return {
        contextId: scope.contextId,
        context:
            scope.type === "STORE"
                ? { type: "STORE", users: { some: { id: scope.adminId, role: "ADMIN" } } }
                : {
                      type: "DEMO",
                      demoSession: { is: { id: scope.sessionId, expiresAt: { gt: new Date() } } },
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

async function readOrders(scope: AdminOrderScope) {
    const { prisma } = await import("@/lib/prisma");
    return prisma.order.findMany({
        where: adminOrderWhere(scope),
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

async function readOrdersState(scope: AdminOrderScope) {
    const { prisma } = await import("@/lib/prisma");
    const orders = await prisma.order.findMany({
        where: adminOrderWhere(scope),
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

export async function getDemoAdminOrders() {
    const scope = await getDemoScope();
    if (!scope) throw new Error("Nenhuma sessão Demo válida encontrada.");
    return readOrders(scope);
}

export async function getDemoAdminOrderById(orderId: string) {
    const scope = await getDemoScope();
    return scope ? readOrder(scope, orderId) : null;
}

export async function getDemoAdminOrdersState() {
    const scope = await getDemoScope();
    return scope ? readOrdersState(scope) : null;
}

export async function getDemoAdminOrderState(orderId: string) {
    const scope = await getDemoScope();
    return scope ? readOrderState(scope, orderId) : null;
}

export async function getStoreAdminOrders() {
    const scope = await getStoreScope();
    return scope ? readOrders(scope) : null;
}

export async function getStoreAdminOrderById(orderId: string) {
    const scope = await getStoreScope();
    return scope ? readOrder(scope, orderId) : null;
}

export async function getStoreAdminOrdersState() {
    const scope = await getStoreScope();
    return scope ? readOrdersState(scope) : null;
}

export async function getStoreAdminOrderState(orderId: string) {
    const scope = await getStoreScope();
    return scope ? readOrderState(scope, orderId) : null;
}
