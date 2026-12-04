import "dotenv/config";
import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { after, before, beforeEach, mock, test } from "node:test";
import pg from "pg";

// Usa um banco descartável local. Cookies e Stripe são controlados; os serviços e SQL são reais.
const originalDatabaseUrl = process.env.DATABASE_URL;
const databaseUrl = new URL(originalDatabaseUrl ?? "postgresql://invalid");
if (!["127.0.0.1", "localhost", "[::1]"].includes(databaseUrl.hostname)) {
    throw new Error("Os testes de simulação exigem DATABASE_URL de um PostgreSQL local.");
}
const databaseName = `sushi_simulation_test_${randomUUID().replaceAll("-", "")}`;
const adminUrl = new URL(databaseUrl);
adminUrl.pathname = "/postgres";
databaseUrl.pathname = `/${databaseName}`;
process.env.DATABASE_URL = databaseUrl.toString();

const request = new AsyncLocalStorage();
const invalidated = [];
mock.module("next/headers", {
    namedExports: {
        cookies: async () => ({
            get: (name) => {
                const value = request.getStore()?.get(name);
                return value === undefined ? undefined : { value };
            },
            set: (name, value) => request.getStore()?.set(name, value),
            delete: ({ name }) => request.getStore()?.delete(name),
        }),
    },
});
mock.module("next/cache", {
    namedExports: { revalidatePath: (...args) => invalidated.push(args) },
});

const checkouts = new Map();
const paymentIntents = new Map();
const refunds = new Map();
const failedCheckouts = new Set();
const refundKeys = new Map();
const refundCalls = [];
let checkoutHook;
let refundStatus = "succeeded";
let loseRefundResponse = false;
const stripe = {
    checkout: {
        sessions: {
            retrieve: async (id) => {
                await checkoutHook?.(id);
                if (failedCheckouts.has(id)) throw new Error("Stripe indisponível no teste");
                assert.ok(checkouts.has(id), "Checkout deve existir no provedor controlado");
                return structuredClone(checkouts.get(id));
            },
        },
    },
    paymentIntents: {
        retrieve: async (id) => {
            assert.ok(paymentIntents.has(id));
            return structuredClone(paymentIntents.get(id));
        },
    },
    refunds: {
        list: ({ payment_intent }) => ({
            async *[Symbol.asyncIterator]() {
                for (const refund of refunds.values()) {
                    if (refund.payment_intent === payment_intent) yield structuredClone(refund);
                }
            },
        }),
        retrieve: async (id) => {
            assert.ok(refunds.has(id));
            return structuredClone(refunds.get(id));
        },
        create: async (params, { idempotencyKey }) => {
            refundCalls.push({ params: structuredClone(params), idempotencyKey });
            if (refundKeys.has(idempotencyKey)) {
                return structuredClone(refunds.get(refundKeys.get(idempotencyKey)));
            }
            const refund = {
                id: `re_${randomUUID()}`,
                object: "refund",
                ...structuredClone(params),
                currency: "brl",
                status: refundStatus,
                failure_reason: null,
            };
            refunds.set(refund.id, refund);
            refundKeys.set(idempotencyKey, refund.id);
            if (loseRefundResponse) {
                loseRefundResponse = false;
                throw new Error("Resposta perdida após criação no provedor");
            }
            return structuredClone(refund);
        },
    },
};
mock.module(new URL("../src/lib/stripe.ts", import.meta.url).href, {
    namedExports: { getStripe: () => stripe },
});

let prisma;
let admin;
let databaseCreated = false;
let simulation;
let mode;
let sessions;
let orders;
let cancellations;
let approval;
let refundRecovery;
let checkoutWebhook;
let refundWebhook;
let actions;
let tokens;

before(async () => {
    admin = new pg.Client({ connectionString: adminUrl.toString() });
    await admin.connect();
    await admin.query(`CREATE DATABASE "${databaseName}"`);
    databaseCreated = true;
    execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], {
        env: process.env,
        stdio: "pipe",
    });
    ({ prisma } = await import("../src/lib/prisma.ts"));
    simulation = await import("../src/services/demo-simulation.ts");
    mode = await import("../src/services/demo-simulation-mode.ts");
    sessions = await import("../src/services/demo-session.ts");
    orders = await import("../src/services/order.ts");
    cancellations = await import("../src/services/order-cancellation-request.ts");
    approval = await import("../src/services/order-cancellation-approval.ts");
    refundRecovery = await import("../src/services/refund-recovery.ts");
    checkoutWebhook = await import("../src/services/stripe-webhook.ts");
    refundWebhook = await import("../src/services/stripe-refund-webhook.ts");
    actions = await import("../src/app/actions/demo-simulation.ts");
    tokens = await import("../src/lib/session-token.ts");
    for (const slug of ["sushi", "temaki", "pack", "beverage"]) {
        await prisma.category.create({ data: { slug, name: slug, sortOrder: 1 } });
    }
});

after(async () => {
    await prisma?.$disconnect();
    if (databaseCreated) {
        await admin.query(
            "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1",
            [databaseName],
        );
        await admin.query(`DROP DATABASE "${databaseName}"`);
    }
    await admin?.end();
    if (originalDatabaseUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = originalDatabaseUrl;
});

beforeEach(() => {
    checkouts.clear();
    paymentIntents.clear();
    refunds.clear();
    failedCheckouts.clear();
    refundKeys.clear();
    refundCalls.length = 0;
    invalidated.length = 0;
    checkoutHook = undefined;
    refundStatus = "succeeded";
    loseRefundResponse = false;
});

async function demo(simulationMode = "AUTOMATIC") {
    const context = await prisma.dataContext.create({ data: { type: "DEMO" } });
    const token = tokens.generateSessionToken();
    const session = await prisma.demoSession.create({
        data: {
            contextId: context.id,
            tokenHash: tokens.hashSessionToken(token),
            simulationMode,
            expiresAt: new Date(Date.now() + 3_600_000),
        },
    });
    const guestToken = tokens.generateSessionToken();
    const guest = await prisma.guestSession.create({
        data: {
            contextId: context.id,
            tokenHash: tokens.hashSessionToken(guestToken),
            expiresAt: session.expiresAt,
        },
    });
    return {
        ...session,
        guestId: guest.id,
        cookies: new Map([
            ["sushi-store-demo-session", token],
            [`sushi-store-guest-session-${context.id}`, guestToken],
        ]),
    };
}

function asDemo(session, callback) {
    return request.run(session.cookies, callback);
}

async function order(session, options = {}) {
    const paid = options.paid ?? true;
    const created = await prisma.order.create({
        data: {
            contextId: session.contextId,
            guestSessionId: session.guestId,
            checkoutRequestId: randomUUID(),
            customerName: "Teste de simulação",
            restaurantName: "Sushi Store",
            fulfillmentType: options.fulfillmentType ?? "DELIVERY",
            status: options.status ?? (paid ? "RECEIVED" : "AWAITING_PAYMENT"),
            paymentStatus: paid ? "PAID" : "PENDING",
            subtotalInCents: 4900,
            deliveryFeeInCents: 0,
            totalInCents: 4900,
            nextSimulationAt: options.due === false ? null : new Date(Date.now() - 1000),
        },
    });
    const paymentId = randomUUID();
    const metadata = { contextId: session.contextId, orderId: created.id, paymentId };
    const expiresAt = Math.floor(Date.now() / 1000) + 1800;
    const payment = await prisma.payment.create({
        data: {
            id: paymentId,
            contextId: session.contextId,
            orderId: created.id,
            attemptNumber: 1,
            status: paid ? "PAID" : "PENDING",
            amountInCents: 4900,
            stripeCheckoutSessionId: `cs_test_${randomUUID()}`,
            stripePaymentIntentId: `pi_${randomUUID()}`,
            paidAt: paid ? new Date() : null,
            expiresAt: new Date(expiresAt * 1000),
            checkoutParams: {
                mode: "payment",
                allowed_payment_method_types: ["card"],
                locale: "pt-BR",
                adaptive_pricing: { enabled: false },
                client_reference_id: created.id,
                success_url: `http://localhost/demo/pedidos/${created.id}`,
                cancel_url: `http://localhost/demo/pedidos/${created.id}`,
                expires_at: expiresAt,
                metadata,
                payment_intent_data: { metadata },
                line_items: [
                    {
                        quantity: 1,
                        price_data: {
                            currency: "brl",
                            unit_amount: 4900,
                            product_data: { name: "Sushi" },
                        },
                    },
                ],
            },
        },
    });
    checkouts.set(payment.stripeCheckoutSessionId, {
        id: payment.stripeCheckoutSessionId,
        object: "checkout.session",
        livemode: false,
        mode: "payment",
        status: "complete",
        payment_status: "paid",
        currency: "brl",
        amount_total: 4900,
        client_reference_id: created.id,
        expires_at: expiresAt,
        metadata,
        payment_intent: payment.stripePaymentIntentId,
    });
    paymentIntents.set(payment.stripePaymentIntentId, {
        id: payment.stripePaymentIntentId,
        livemode: false,
        status: "succeeded",
        currency: "brl",
        amount: 4900,
        amount_received: 4900,
        metadata,
        latest_charge: {
            id: `ch_${randomUUID()}`,
            payment_intent: payment.stripePaymentIntentId,
            livemode: false,
            status: "succeeded",
            paid: true,
            captured: true,
            currency: "brl",
            amount: 4900,
            amount_captured: 4900,
            amount_refunded: 0,
            refunded: false,
            disputed: false,
            payment_method_details: { type: "card" },
        },
    });
    return { ...created, payment };
}

async function cancellation(session, target, age = 20_000) {
    await asDemo(session, () =>
        cancellations.requestPaidDemoOrderCancellation({
            contextId: session.contextId,
            orderId: target.id,
            expectedVersion: target.version,
        }),
    );
    const pending = await prisma.orderCancellationRequest.findFirstOrThrow({
        where: { orderId: target.id },
    });
    return prisma.orderCancellationRequest.update({
        where: { id: pending.id },
        data: { createdAt: new Date(Date.now() - age) },
    });
}

async function state(id) {
    return prisma.order.findUniqueOrThrow({
        where: { id },
        include: {
            statusHistory: true,
            cancellationRequests: true,
            payments: { include: { refunds: true } },
        },
    });
}

test("novas sessões começam em automático e a restauração invalida o contexto antigo", async () => {
    const created = await sessions.createDemoSession(new Date(Date.now() + 3_600_000));
    const session = await sessions.getDemoSessionByToken(created.token);
    assert.equal(session.simulationMode, "AUTOMATIC");
    const restored = await sessions.resetDemoSession(session.id, session.contextId);
    assert.notEqual(restored.contextId, session.contextId);
    const jar = new Map([["sushi-store-demo-session", created.token]]);
    await request.run(jar, () =>
        assert.rejects(simulation.processDemoSimulation(session.contextId), /alterada/),
    );
    assert.equal(await prisma.dataContext.count({ where: { id: session.contextId } }), 0);
});

for (const [fulfillmentType, statuses] of [
    ["DELIVERY", ["PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"]],
    ["PICKUP", ["PREPARING", "READY_FOR_PICKUP", "PICKED_UP"]],
]) {
    test(`${fulfillmentType}: avança as três etapas e encerra o agendamento`, async () => {
        const session = await demo();
        const target = await order(session, { fulfillmentType });
        for (const status of statuses) {
            await prisma.order.update({
                where: { id: target.id },
                data: { nextSimulationAt: new Date(Date.now() - 1000) },
            });
            const result = await asDemo(session, () =>
                simulation.processDemoSimulation(session.contextId),
            );
            assert.deepEqual(result.advancedOrderIds, [target.id]);
            assert.equal((await state(target.id)).status, status);
        }
        const final = await state(target.id);
        assert.equal(final.nextSimulationAt, null);
        assert.equal(final.statusHistory.length, 3);
        assert.ok(final.statusHistory.every((entry) => entry.source === "DEMO_SIMULATION"));
        assert.equal(
            (await asDemo(session, () => simulation.processDemoSimulation(session.contextId)))
                .selected,
            0,
        );
    });
}

test("webhook agenda somente depois da confirmação e a repetição não reinicia o prazo", async () => {
    const session = await demo();
    const target = await order(session, { paid: false, due: false });
    assert.equal((await state(target.id)).nextSimulationAt, null);
    const event = {
        id: `evt_${randomUUID()}`,
        type: "checkout.session.completed",
        livemode: false,
        created: Math.floor(Date.now() / 1000),
        data: { object: checkouts.get(target.payment.stripeCheckoutSessionId) },
    };
    const start = Date.now();
    assert.equal(await checkoutWebhook.processDemoCheckoutWebhook(event), "PROCESSED");
    const confirmed = await state(target.id);
    assert.equal(confirmed.status, "RECEIVED");
    assert.ok(confirmed.nextSimulationAt.getTime() >= start + 60_000);
    assert.equal(await checkoutWebhook.processDemoCheckoutWebhook(event), "DUPLICATE");
    assert.equal(
        (await state(target.id)).nextSimulationAt.getTime(),
        confirmed.nextSimulationAt.getTime(),
    );
});

test("ignora horários futuros, pedidos não pagos e outras sessões", async () => {
    const session = await demo();
    const other = await demo();
    const future = await order(session);
    const unpaid = await order(session, { paid: false });
    const foreign = await order(other);
    await prisma.order.update({
        where: { id: future.id },
        data: { nextSimulationAt: new Date(Date.now() + 60_000) },
    });
    assert.equal(
        (await asDemo(session, () => simulation.processDemoSimulation(session.contextId))).selected,
        0,
    );
    for (const target of [future, unpaid, foreign])
        assert.equal((await state(target.id)).version, 0);
    await asDemo(session, () =>
        assert.rejects(simulation.processDemoSimulation(other.contextId), /alterada/),
    );
});

test("duas abas avançam o mesmo pedido uma única vez", async () => {
    const session = await demo();
    const target = await order(session);
    const results = await asDemo(session, () =>
        Promise.all([
            simulation.processDemoSimulation(session.contextId),
            simulation.processDemoSimulation(session.contextId),
        ]),
    );
    assert.equal(
        results.reduce((count, result) => count + result.advancedOrderIds.length, 0),
        1,
    );
    const final = await state(target.id);
    assert.equal(final.version, 1);
    assert.equal(final.statusHistory.length, 1);
    assert.ok(final.nextSimulationAt.getTime() > Date.now() + 35_000);
});

test("pausa remove horários, bloqueia candidato antigo e permite avanço manual", async () => {
    const session = await demo();
    const target = await order(session);
    const [candidate] = await simulation.getDemoOrdersDueForAdvance(prisma, session, new Date());
    await asDemo(session, () =>
        mode.updateDemoSimulationMode({
            contextId: session.contextId,
            expectedMode: "AUTOMATIC",
            simulationMode: "MANUAL",
        }),
    );
    assert.equal(await simulation.advanceScheduledDemoOrder(session, candidate), null);
    const paused = await state(target.id);
    assert.equal(paused.nextSimulationAt, null);
    const advanced = await asDemo(session, () =>
        orders.advanceDemoOrder({
            contextId: session.contextId,
            orderId: target.id,
            expectedVersion: paused.version,
        }),
    );
    assert.equal(advanced.status, "PREPARING");
    const start = Date.now();
    await asDemo(session, () =>
        mode.updateDemoSimulationMode({
            contextId: session.contextId,
            expectedMode: "MANUAL",
            simulationMode: "AUTOMATIC",
        }),
    );
    const resumed = await state(target.id);
    assert.ok(resumed.nextSimulationAt.getTime() >= start + 40_000);
    assert.equal(resumed.statusHistory.length, 1);
    await asDemo(session, () =>
        assert.rejects(
            orders.advanceDemoOrder({
                contextId: session.contextId,
                orderId: target.id,
                expectedVersion: resumed.version,
            }),
            /Pause/,
        ),
    );
});

test("troca de modo rejeita tela desatualizada e revalida o layout mesmo sem pedidos", async () => {
    const session = await demo("MANUAL");
    await asDemo(session, () =>
        actions.updateDemoSimulationModeAction({
            contextId: session.contextId,
            expectedMode: "MANUAL",
            simulationMode: "AUTOMATIC",
        }),
    );
    assert.ok(invalidated.some(([path, type]) => path === "/demo" && type === "layout"));
    await asDemo(session, () =>
        assert.rejects(
            mode.updateDemoSimulationMode({
                contextId: session.contextId,
                expectedMode: "MANUAL",
                simulationMode: "AUTOMATIC",
            }),
            /mudou/,
        ),
    );
});

test("solicitar cancelamento limpa o horário e respeita os dez segundos mínimos", async () => {
    const session = await demo();
    const target = await order(session);
    const pending = await cancellation(session, target, 0);
    assert.equal((await state(target.id)).nextSimulationAt, null);
    assert.equal(
        (await asDemo(session, () => simulation.processDemoSimulation(session.contextId))).selected,
        0,
    );
    await asDemo(session, () =>
        assert.rejects(
            approval.approveDemoOrderCancellationRequest(
                {
                    contextId: session.contextId,
                    orderId: target.id,
                    cancellationRequestId: pending.id,
                    expectedVersion: 1,
                },
                "AUTOMATIC",
            ),
            /disponível/,
        ),
    );
    assert.equal(refundCalls.length, 0);
});

test("aprovação automática cancela e reembolsa uma única vez, sem avançar ao preparo", async () => {
    const session = await demo();
    const target = await order(session);
    await cancellation(session, target);
    const result = await asDemo(session, () =>
        actions.processDemoSimulationAction(session.contextId),
    );
    assert.equal(result.approved, 1);
    assert.equal(result.advanced, 0);
    assert.equal(result.failed, 0);
    const final = await state(target.id);
    assert.equal(final.status, "CANCELLED");
    assert.equal(final.paymentStatus, "REFUNDED");
    assert.equal(final.nextSimulationAt, null);
    assert.equal(final.cancellationRequests[0].status, "APPROVED");
    assert.deepEqual(
        final.statusHistory.map((entry) => [entry.toStatus, entry.source]),
        [["CANCELLED", "DEMO_SIMULATION"]],
    );
    assert.equal(final.payments[0].refunds.length, 1);
    assert.equal(refundCalls.length, 1);
    assert.equal(refundCalls[0].params.amount, 4900);
    assert.equal(refundCalls[0].idempotencyKey, `demo-refund:${final.payments[0].refunds[0].id}`);
    assert.ok(invalidated.some(([path]) => path === `/demo/pedidos/${target.id}`));
    await asDemo(session, () => actions.processDemoSimulationAction(session.contextId));
    assert.equal(refundCalls.length, 1);
});

test("duas abas aprovam uma única solicitação e criam um único reembolso", async () => {
    const session = await demo();
    const target = await order(session);
    await cancellation(session, target);
    const results = await asDemo(session, () =>
        Promise.all([
            simulation.processDemoSimulation(session.contextId),
            simulation.processDemoSimulation(session.contextId),
        ]),
    );
    assert.equal(
        results.reduce((count, result) => count + result.approvedOrderIds.length, 0),
        1,
    );
    assert.equal(
        results.reduce((count, result) => count + result.failed, 0),
        0,
    );
    assert.equal(refundCalls.length, 1);
    assert.equal((await state(target.id)).payments[0].refunds.length, 1);
});

test("pausar durante consultas financeiras impede a reserva automática", async () => {
    const session = await demo();
    const target = await order(session);
    await cancellation(session, target);
    checkoutHook = async () => {
        checkoutHook = undefined;
        await mode.updateDemoSimulationMode({
            contextId: session.contextId,
            expectedMode: "AUTOMATIC",
            simulationMode: "MANUAL",
        });
    };
    const result = await asDemo(session, () => simulation.processDemoSimulation(session.contextId));
    assert.equal(result.approvedOrderIds.length, 0);
    assert.equal(result.failed, 0);
    assert.equal(refundCalls.length, 0);
    assert.equal((await state(target.id)).cancellationRequests[0].status, "PENDING");
});

test("modo manual preserva a decisão humana e a origem ADMIN", async () => {
    const session = await demo("MANUAL");
    const target = await order(session, { due: false });
    const pending = await cancellation(session, target);
    assert.equal(
        (await asDemo(session, () => simulation.processDemoSimulation(session.contextId))).selected,
        0,
    );
    await asDemo(session, () =>
        approval.approveDemoOrderCancellationRequest({
            contextId: session.contextId,
            orderId: target.id,
            cancellationRequestId: pending.id,
            expectedVersion: 1,
        }),
    );
    assert.equal((await state(target.id)).statusHistory[0].source, "ADMIN");
});

test("rejeição manual preserva o pedido pago e permite retomar a simulação", async () => {
    const session = await demo("MANUAL");
    const target = await order(session, { due: false });
    const pending = await cancellation(session, target);
    await asDemo(session, () =>
        cancellations.rejectDemoOrderCancellationRequest({
            contextId: session.contextId,
            orderId: target.id,
            cancellationRequestId: pending.id,
            expectedVersion: 1,
        }),
    );
    const rejected = await state(target.id);
    assert.equal(rejected.status, "RECEIVED");
    assert.equal(rejected.paymentStatus, "PAID");
    assert.equal(rejected.cancellationRequests[0].status, "REJECTED");
    await asDemo(session, () =>
        mode.updateDemoSimulationMode({
            contextId: session.contextId,
            expectedMode: "MANUAL",
            simulationMode: "AUTOMATIC",
        }),
    );
    assert.ok((await state(target.id)).nextSimulationAt.getTime() > Date.now() + 55_000);
    assert.equal(refundCalls.length, 0);
});

test("pedido em preparo recusa solicitação de cancelamento", async () => {
    const session = await demo();
    const target = await order(session, { status: "PREPARING" });
    await asDemo(session, () =>
        assert.rejects(
            cancellations.requestPaidDemoOrderCancellation({
                contextId: session.contextId,
                orderId: target.id,
                expectedVersion: target.version,
            }),
            /não permite solicitar cancelamento/,
        ),
    );
    assert.equal((await state(target.id)).cancellationRequests.length, 0);
    assert.equal(refundCalls.length, 0);
});

test("erro em uma solicitação não bloqueia os outros pedidos e é informado pela action", async (t) => {
    const session = await demo();
    const broken = await order(session);
    const healthy = await order(session);
    const advancing = await order(session);
    await cancellation(session, broken);
    await cancellation(session, healthy);
    failedCheckouts.add(broken.payment.stripeCheckoutSessionId);
    const log = t.mock.method(console, "error", () => {});
    const result = await asDemo(session, () =>
        actions.processDemoSimulationAction(session.contextId),
    );
    assert.equal(result.failed, 1);
    assert.equal(result.approved, 1);
    assert.equal(result.advanced, 1);
    assert.equal(log.mock.callCount(), 1);
    assert.equal((await state(broken.id)).cancellationRequests[0].status, "PENDING");
    assert.equal((await state(healthy.id)).status, "CANCELLED");
    assert.equal((await state(advancing.id)).status, "PREPARING");
});

test("resposta perdida preserva a reserva e a retomada recupera o mesmo reembolso", async (t) => {
    const session = await demo();
    const target = await order(session);
    await cancellation(session, target);
    loseRefundResponse = true;
    t.mock.method(console, "error", () => {});
    await asDemo(session, () => simulation.processDemoSimulation(session.contextId));
    const reserved = await state(target.id);
    assert.equal(reserved.paymentStatus, "REFUND_PENDING");
    const attempt = reserved.payments[0].refunds[0];
    assert.equal(attempt.status, "PENDING");
    await asDemo(session, () =>
        refundRecovery.resumeDemoRefund({
            contextId: session.contextId,
            orderId: target.id,
            refundId: attempt.id,
            expectedVersion: reserved.version,
        }),
    );
    assert.equal((await state(target.id)).paymentStatus, "REFUNDED");
    assert.equal(refundCalls.length, 1);
    assert.equal(refunds.size, 1);
});

test("reembolso pendente é confirmado por webhook sem duplicar histórico ou tentativa", async () => {
    const session = await demo();
    const target = await order(session);
    await cancellation(session, target);
    refundStatus = "pending";
    await asDemo(session, () => simulation.processDemoSimulation(session.contextId));
    assert.equal((await state(target.id)).paymentStatus, "REFUND_PENDING");
    const stripeRefund = [...refunds.values()][0];
    stripeRefund.status = "succeeded";
    const event = {
        id: `evt_${randomUUID()}`,
        type: "refund.updated",
        livemode: false,
        created: Math.floor(Date.now() / 1000),
        data: { object: structuredClone(stripeRefund) },
    };
    assert.equal(await refundWebhook.processDemoRefundWebhook(event), "PROCESSED");
    assert.equal(await refundWebhook.processDemoRefundWebhook(event), "DUPLICATE");
    const final = await state(target.id);
    assert.equal(final.paymentStatus, "REFUNDED");
    assert.equal(final.statusHistory.length, 1);
    assert.equal(final.payments[0].refunds.length, 1);
});

test("sessão expirada e cookie ausente impedem qualquer processamento", async () => {
    const session = await demo();
    const target = await order(session);
    await prisma.demoSession.update({
        where: { id: session.id },
        data: { expiresAt: new Date(Date.now() - 1000) },
    });
    assert.equal(
        (await simulation.getDemoOrdersDueForAdvance(prisma, session, new Date())).length,
        0,
    );
    await asDemo(session, () =>
        assert.rejects(simulation.processDemoSimulation(session.contextId), /inválida/),
    );
    await request.run(new Map(), () =>
        assert.rejects(simulation.processDemoSimulation(session.contextId), /inválida/),
    );
    assert.equal((await state(target.id)).version, 0);
});
