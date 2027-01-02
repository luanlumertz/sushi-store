import { randomUUID } from "node:crypto";
import type { Session } from "next-auth";
import { afterAll, afterEach, assert, beforeEach, describe, test, vi } from "vitest";
import { STORE_CONTEXT_ID } from "@/data/store-context";
import type { Prisma } from "@/generated/prisma/client";
import { setDemoSessionCookie } from "@/lib/auth/demo-session-cookie";
import { getOrCreateDemoGuestSession } from "@/lib/auth/guest-session-cookie";
import { prisma } from "@/lib/prisma";
import { createDemoSession } from "@/services/demo/demo-session";
import { getDemoActiveOrders } from "@/services/orders/customer-orders";
import { getDemoOrderByCheckoutRequestId, getDemoOrderById } from "@/services/orders/order";

// Os cookies e a sessão Auth.js representam a requisição. Os serviços consultam o banco real.
const { request, demoAuth } = vi.hoisted(() => ({
    request: { cookies: new Map<string, string>() },
    demoAuth: vi.fn<() => Promise<Session | null>>(),
}));

vi.mock("next/headers", () => ({
    cookies: async () => ({
        get(name: string) {
            const value = request.cookies.get(name);
            return value === undefined ? undefined : { name, value };
        },
        set: (name: string, value: string) => request.cookies.set(name, value),
    }),
}));

vi.mock("@/auth", () => ({ auth: demoAuth }));
vi.mock("@/store-auth", () => ({ adminAuth: async () => null }));
vi.mock("@/store-customer-auth", () => ({ storeCustomerAuth: async () => null }));

const demoContextIds: string[] = [];
const orderIds: string[] = [];

type DemoSession = Awaited<ReturnType<typeof createDemoSession>>;

async function startDemo() {
    const demo = await createDemoSession(new Date(Date.now() + 60 * 60_000));
    demoContextIds.push(demo.contextId);
    return demo;
}

async function visitDemo(demo: DemoSession) {
    request.cookies = new Map();
    await setDemoSessionCookie(demo.token, demo.expiresAt);
    const guest = await getOrCreateDemoGuestSession(demo.contextId);
    return { contextId: demo.contextId, guestSessionId: guest.id, cookies: request.cookies };
}

async function createOrder(
    data: Pick<Prisma.OrderUncheckedCreateInput, "contextId" | "guestSessionId" | "userId"> &
        Partial<
            Pick<
                Prisma.OrderUncheckedCreateInput,
                "status" | "paymentStatus" | "checkoutRequestId" | "fulfillmentType"
            >
        >,
) {
    const subtotalInCents = 4000;
    const deliveryFeeInCents = data.fulfillmentType === "PICKUP" ? 0 : 600;
    const { id } = await prisma.order.create({
        data: {
            checkoutRequestId: randomUUID(),
            customerName: "Cliente de teste",
            restaurantName: "Sushi Store",
            fulfillmentType: "DELIVERY",
            status: "RECEIVED",
            paymentStatus: "PAID",
            subtotalInCents,
            deliveryFeeInCents,
            totalInCents: subtotalInCents + deliveryFeeInCents,
            ...data,
        },
        select: { id: true },
    });
    orderIds.push(id);
    return id;
}

beforeEach(() => {
    request.cookies = new Map();
    demoAuth.mockReset();
    demoAuth.mockResolvedValue(null);
});

afterEach(async () => {
    const createdOrders = orderIds.splice(0);
    const createdContexts = demoContextIds.splice(0);
    await prisma.$transaction([
        prisma.order.deleteMany({ where: { id: { in: createdOrders } } }),
        prisma.demoSession.deleteMany({ where: { contextId: { in: createdContexts } } }),
        prisma.product.deleteMany({ where: { contextId: { in: createdContexts } } }),
        prisma.dataContext.deleteMany({ where: { id: { in: createdContexts }, type: "DEMO" } }),
    ]);
});

afterAll(async () => {
    await prisma.$disconnect();
});

describe("Acesso aos pedidos da Demo", () => {
    test("separa os pedidos de duas sessões mesmo quando o identificador do checkout é igual", async () => {
        const firstVisitor = await visitDemo(await startDemo());
        const secondVisitor = await visitDemo(await startDemo());
        const checkoutRequestId = randomUUID();
        const firstOrderId = await createOrder({
            contextId: firstVisitor.contextId,
            guestSessionId: firstVisitor.guestSessionId,
            checkoutRequestId,
        });
        const secondOrderId = await createOrder({
            contextId: secondVisitor.contextId,
            guestSessionId: secondVisitor.guestSessionId,
            checkoutRequestId,
        });

        request.cookies = firstVisitor.cookies;
        assert.strictEqual((await getDemoOrderById(firstOrderId))?.id, firstOrderId);
        assert.isNull(await getDemoOrderById(secondOrderId));
        assert.isNull(await getDemoActiveOrders(secondVisitor.contextId));
        assert.isNull(
            await getDemoOrderByCheckoutRequestId(secondVisitor.contextId, checkoutRequestId),
        );
        assert.strictEqual(
            (await getDemoOrderByCheckoutRequestId(firstVisitor.contextId, checkoutRequestId))?.id,
            firstOrderId,
        );

        request.cookies = secondVisitor.cookies;
        assert.strictEqual((await getDemoOrderById(secondOrderId))?.id, secondOrderId);
        assert.isNull(await getDemoOrderById(firstOrderId));
        const activeOrders = await getDemoActiveOrders(secondVisitor.contextId);
        assert.deepEqual(
            activeOrders?.map(({ id }) => id),
            [secondOrderId],
        );
    });

    test("impede que uma sessão da Demo abra um pedido da Loja", async () => {
        await visitDemo(await startDemo());
        const storeOrderId = await createOrder({ contextId: STORE_CONTEXT_ID });

        assert.isNull(await getDemoOrderById(storeOrderId));
    });

    test("distingue visitantes dentro da mesma sessão Demo", async () => {
        const demo = await startDemo();
        const firstVisitor = await visitDemo(demo);
        const secondVisitor = await visitDemo(demo);
        const firstOrderId = await createOrder({
            contextId: demo.contextId,
            guestSessionId: firstVisitor.guestSessionId,
        });
        const secondOrderId = await createOrder({
            contextId: demo.contextId,
            guestSessionId: secondVisitor.guestSessionId,
        });

        assert.isNull(await getDemoOrderById(firstOrderId));
        const activeOrders = await getDemoActiveOrders(demo.contextId);
        assert.deepEqual(
            activeOrders?.map(({ id }) => id),
            [secondOrderId],
        );
    });

    test("restringe um pedido vinculado à conta ao cliente que é dono dele", async () => {
        const demo = await startDemo();
        const visitor = await visitDemo(demo);
        const [owner, otherCustomer] = await Promise.all(
            ["cliente@example.test", "outro@example.test"].map((email) =>
                prisma.user.create({
                    data: {
                        contextId: demo.contextId,
                        name: "Cliente de teste",
                        email,
                        passwordHash: "fixture",
                    },
                    select: { id: true },
                }),
            ),
        );
        const orderId = await createOrder({
            contextId: demo.contextId,
            guestSessionId: visitor.guestSessionId,
            userId: owner.id,
        });

        assert.isNull(await getDemoOrderById(orderId));
        assert.deepEqual(await getDemoActiveOrders(demo.contextId), []);

        const expires = demo.expiresAt.toISOString();
        demoAuth.mockResolvedValue({
            expires,
            user: { id: otherCustomer.id, contextId: demo.contextId, role: "CUSTOMER" },
        });
        assert.isNull(await getDemoOrderById(orderId));
        assert.deepEqual(await getDemoActiveOrders(demo.contextId, otherCustomer.id), []);

        demoAuth.mockResolvedValue({
            expires,
            user: { id: owner.id, contextId: demo.contextId, role: "CUSTOMER" },
        });
        assert.strictEqual((await getDemoOrderById(orderId))?.id, orderId);
        const activeOrders = await getDemoActiveOrders(demo.contextId, owner.id);
        assert.deepEqual(
            activeOrders?.map(({ id }) => id),
            [orderId],
        );
    });

    test("recusa o acesso após a expiração da sessão de visitante", async () => {
        const visitor = await visitDemo(await startDemo());
        const orderId = await createOrder({
            contextId: visitor.contextId,
            guestSessionId: visitor.guestSessionId,
        });

        assert.strictEqual((await getDemoOrderById(orderId))?.id, orderId);
        await prisma.guestSession.update({
            where: { id: visitor.guestSessionId },
            data: { expiresAt: new Date(0) },
        });

        assert.isNull(await getDemoOrderById(orderId));
        assert.deepEqual(await getDemoActiveOrders(visitor.contextId), []);
    });
});

describe("Pedidos ativos da Demo", () => {
    test("mantém pedidos em andamento e exclui entregues, retirados e cancelados", async () => {
        const { contextId, guestSessionId } = await visitDemo(await startDemo());
        const preparing = await createOrder({ contextId, guestSessionId, status: "PREPARING" });
        const awaitingPayment = await createOrder({
            contextId,
            guestSessionId,
            status: "AWAITING_PAYMENT",
            paymentStatus: "PENDING",
        });
        await createOrder({ contextId, guestSessionId, status: "DELIVERED" });
        await createOrder({
            contextId,
            guestSessionId,
            fulfillmentType: "PICKUP",
            status: "PICKED_UP",
        });
        await createOrder({
            contextId,
            guestSessionId,
            status: "CANCELLED",
            paymentStatus: "REFUNDED",
        });

        const activeOrders = await getDemoActiveOrders(contextId);
        assert.sameMembers(activeOrders?.map(({ id }) => id) ?? [], [preparing, awaitingPayment]);
    });
});
