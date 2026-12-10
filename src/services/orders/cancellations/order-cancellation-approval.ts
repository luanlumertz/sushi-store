import "server-only";

import {
    getCurrentDemoCancellationRequestForDecision,
    prepareDemoOrderCancellationDecision,
} from "@/services/orders/cancellations/order-cancellation-request";
import { getStripe } from "@/lib/stripe/client";
import { stripeRefundParamsSchema } from "@/schemas/refund";
import { Prisma, type DemoSimulationMode } from "@/generated/prisma/client";
import { randomUUID } from "node:crypto";
import { processDemoRefund } from "@/services/payments/refunds/refund";

export function validateDemoPaymentForCancellationApproval(
    request: Awaited<ReturnType<typeof getCurrentDemoCancellationRequestForDecision>>,
) {
    const order = request.order;
    const payment = order.payments[0];

    if (order.payments.length !== 1 || !payment) {
        throw new Error(
            "É necessário identificar um único pagamento confirmado para aprovar o cancelamento.",
        );
    }

    const paymentIntentId = payment.stripePaymentIntentId;
    const checkoutSessionId = payment.stripeCheckoutSessionId;

    if (
        order.status !== "RECEIVED" ||
        order.paymentStatus !== "PAID" ||
        payment.status !== "PAID" ||
        payment.livemode ||
        payment.currency !== "brl" ||
        payment.orderId !== order.id ||
        payment.contextId !== request.contextId ||
        payment.amountInCents <= 0 ||
        payment.amountInCents !== order.totalInCents ||
        !payment.paidAt ||
        !paymentIntentId ||
        !checkoutSessionId
    ) {
        throw new Error("O pagamento registrado não permite aprovar esse cancelamento.");
    }

    return {
        ...payment,
        stripePaymentIntentId: paymentIntentId,
        stripeCheckoutSessionId: checkoutSessionId,
    };
}

export async function prepareDemoOrderCancellationApproval(
    input: unknown,
    expectedMode: DemoSimulationMode = "MANUAL",
) {
    const prepared = await prepareDemoOrderCancellationDecision(input, expectedMode);

    const { prisma } = await import("@/lib/prisma");

    const request = await getCurrentDemoCancellationRequestForDecision(prisma, prepared);

    const payment = validateDemoPaymentForCancellationApproval(request);

    return {
        ...prepared,
        request,
        payment,
    };
}

export async function getDemoCheckoutForCancellationApproval(
    prepared: Awaited<ReturnType<typeof prepareDemoOrderCancellationApproval>>,
) {
    const { payment } = prepared;

    const checkout = await getStripe().checkout.sessions.retrieve(payment.stripeCheckoutSessionId);

    const paymentIntentId =
        typeof checkout.payment_intent === "string"
            ? checkout.payment_intent
            : checkout.payment_intent?.id;

    if (
        checkout.id !== payment.stripeCheckoutSessionId ||
        checkout.livemode ||
        checkout.mode !== "payment" ||
        checkout.status !== "complete" ||
        checkout.payment_status !== "paid" ||
        checkout.currency !== payment.currency ||
        checkout.amount_total !== payment.amountInCents ||
        checkout.client_reference_id !== payment.orderId ||
        checkout.metadata?.contextId !== payment.contextId ||
        checkout.metadata?.orderId !== payment.orderId ||
        checkout.metadata?.paymentId !== payment.id ||
        paymentIntentId !== payment.stripePaymentIntentId ||
        !payment.expiresAt ||
        checkout.expires_at * 1000 !== payment.expiresAt.getTime()
    ) {
        throw new Error("O Checkout Stripe não corresponde ao pagamento confirmado deste pedido.");
    }

    return checkout;
}

export async function getDemoPaymentIntentForCancellationApproval(
    prepared: Awaited<ReturnType<typeof prepareDemoOrderCancellationApproval>>,
) {
    const { payment } = prepared;

    const paymentIntent = await getStripe().paymentIntents.retrieve(payment.stripePaymentIntentId, {
        expand: ["latest_charge"],
    });

    if (
        paymentIntent.id !== payment.stripePaymentIntentId ||
        paymentIntent.livemode ||
        paymentIntent.status !== "succeeded" ||
        paymentIntent.currency !== payment.currency ||
        paymentIntent.amount !== payment.amountInCents ||
        paymentIntent.amount_received !== payment.amountInCents ||
        paymentIntent.metadata.contextId !== payment.contextId ||
        paymentIntent.metadata.orderId !== payment.orderId ||
        paymentIntent.metadata.paymentId !== payment.id
    ) {
        throw new Error("O PaymentIntent não corresponde ao pagamento confirmado deste pedido.");
    }

    const charge = paymentIntent.latest_charge;

    if (!charge || typeof charge === "string") {
        throw new Error("Não foi possível identificar a cobrança do pagamento.");
    }

    const chargePaymentIntentId =
        typeof charge.payment_intent === "string"
            ? charge.payment_intent
            : charge.payment_intent?.id;

    if (
        chargePaymentIntentId !== paymentIntent.id ||
        charge.livemode ||
        charge.status !== "succeeded" ||
        !charge.paid ||
        !charge.captured ||
        charge.currency !== payment.currency ||
        charge.amount !== payment.amountInCents ||
        charge.amount_captured !== payment.amountInCents ||
        charge.payment_method_details?.type !== "card" ||
        charge.refunded ||
        charge.amount_refunded !== 0 ||
        charge.disputed
    ) {
        throw new Error(
            "A situação atual da cobrança não permite iniciar esse reembolso integral.",
        );
    }

    return {
        paymentIntent,
        charge,
    };
}

export async function assertNoBlockingDemoRefundsForApproval(
    prepared: Awaited<ReturnType<typeof prepareDemoOrderCancellationApproval>>,
) {
    const { payment } = prepared;

    const refunds = getStripe().refunds.list({
        payment_intent: payment.stripePaymentIntentId,
        limit: 100,
    });

    for await (const refund of refunds) {
        const paymentIntentId =
            typeof refund.payment_intent === "string"
                ? refund.payment_intent
                : refund.payment_intent?.id;

        if (
            paymentIntentId !== payment.stripePaymentIntentId ||
            refund.currency !== payment.currency
        ) {
            throw new Error("O reembolso retornado não corresponde ao pagamento deste pedido.");
        }

        if (!["failed", "canceled"].includes(refund.status ?? "")) {
            throw new Error("O pagamento já possui um reembolso que impede uma nova tentativa.");
        }
    }
}

export function buildDemoRefundParamsForApproval(
    prepared: Awaited<ReturnType<typeof prepareDemoOrderCancellationApproval>>,
    refundId: string,
) {
    const { payment, request } = prepared;

    return stripeRefundParamsSchema.parse({
        payment_intent: payment.stripePaymentIntentId,
        amount: payment.amountInCents,
        reason: "requested_by_customer",
        metadata: {
            contextId: payment.contextId,
            orderId: payment.orderId,
            paymentId: payment.id,
            cancellationRequestId: request.id,
            refundId,
        },
    });
}

export async function getCurrentDemoStateForCancellationApproval(
    tx: Prisma.TransactionClient,
    prepared: Awaited<ReturnType<typeof prepareDemoOrderCancellationApproval>>,
) {
    const request = await getCurrentDemoCancellationRequestForDecision(tx, prepared);

    const payment = validateDemoPaymentForCancellationApproval(request);
    const previousPayment = prepared.payment;

    if (
        payment.id !== previousPayment.id ||
        payment.stripePaymentIntentId !== previousPayment.stripePaymentIntentId ||
        payment.stripeCheckoutSessionId !== previousPayment.stripeCheckoutSessionId ||
        payment.amountInCents !== previousPayment.amountInCents ||
        payment.currency !== previousPayment.currency ||
        payment.paidAt?.getTime() !== previousPayment.paidAt?.getTime() ||
        payment.expiresAt?.getTime() !== previousPayment.expiresAt?.getTime()
    ) {
        throw new Error("O pagamento mudou durante a aprovação. Atualize os detalhes do pedido.");
    }

    const refunds = await tx.refund.findMany({
        where: {
            paymentId: payment.id,
            contextId: payment.contextId,
        },
        orderBy: { attemptNumber: "desc" },
        select: {
            attemptNumber: true,
            status: true,
        },
    });

    if (refunds.some((refund) => !["FAILED", "CANCELED"].includes(refund.status))) {
        throw new Error(
            "Já existe uma tentativa de reembolso ativa ou concluída para esse pagamento.",
        );
    }

    return {
        request,
        payment,
        attemptNumber: (refunds[0]?.attemptNumber ?? 0) + 1,
    };
}

export async function applyDemoOrderCancellationApproval(
    tx: Prisma.TransactionClient,
    prepared: Awaited<ReturnType<typeof prepareDemoOrderCancellationApproval>>,
) {
    const { request, payment, attemptNumber } = await getCurrentDemoStateForCancellationApproval(
        tx,
        prepared,
    );

    const refundId = randomUUID();
    const now = new Date();

    const refundParams = buildDemoRefundParamsForApproval(
        { ...prepared, request, payment },
        refundId,
    );

    await tx.payment.update({
        where: {
            id_contextId: {
                id: payment.id,
                contextId: payment.contextId,
            },
            status: "PAID",
            stripePaymentIntentId: payment.stripePaymentIntentId,
        },
        data: {
            status: "REFUND_PENDING",
        },
    });

    const order = await tx.order.update({
        where: {
            id_contextId: {
                id: request.order.id,
                contextId: request.contextId,
            },
            version: request.order.version,
            status: "RECEIVED",
            paymentStatus: "PAID",
            cancellationRequests: {
                some: {
                    id: request.id,
                    status: "PENDING",
                    decidedAt: null,
                },
            },
            context: {
                type: "DEMO",
                demoSession: {
                    is: {
                        id: prepared.session.id,
                        simulationMode: prepared.expectedMode,
                        expiresAt: { gt: now },
                    },
                },
            },
        },
        data: {
            status: "CANCELLED",
            paymentStatus: "REFUND_PENDING",
            nextSimulationAt: null,
            version: { increment: 1 },
            cancellationRequests: {
                update: {
                    where: {
                        id_contextId: {
                            id: request.id,
                            contextId: request.contextId,
                        },
                        status: "PENDING",
                        decidedAt: null,
                    },
                    data: {
                        status: "APPROVED",
                        decidedAt: now,
                    },
                },
            },
            statusHistory: {
                create: {
                    orderVersion: request.order.version + 1,
                    fromStatus: request.order.status,
                    toStatus: "CANCELLED",
                    source: prepared.expectedMode === "AUTOMATIC" ? "DEMO_SIMULATION" : "ADMIN",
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

    const refund = await tx.refund.create({
        data: {
            id: refundId,
            orderId: order.id,
            contextId: order.contextId,
            paymentId: payment.id,
            cancellationRequestId: request.id,
            attemptNumber,
            status: "PENDING",
            amountInCents: payment.amountInCents,
            currency: payment.currency,
            livemode: false,
            refundParams,
            stripePaymentIntentId: payment.stripePaymentIntentId,
        },
    });

    return {
        order,
        refund,
    };
}

export async function reserveDemoOrderCancellationApproval(
    input: unknown,
    expectedMode: DemoSimulationMode = "MANUAL",
) {
    const prepared = await prepareDemoOrderCancellationApproval(input, expectedMode);

    await getDemoCheckoutForCancellationApproval(prepared);
    await getDemoPaymentIntentForCancellationApproval(prepared);
    await assertNoBlockingDemoRefundsForApproval(prepared);

    const { prisma } = await import("@/lib/prisma");
    const maxAttempts = 3;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
            return await prisma.$transaction(
                (tx) => applyDemoOrderCancellationApproval(tx, prepared),
                {
                    isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
                },
            );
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

    throw new Error("Não foi possível registrar a aprovação do cancelamento.");
}

export async function approveDemoOrderCancellationRequest(
    input: unknown,
    expectedMode: DemoSimulationMode = "MANUAL",
) {
    const { order, refund } = await reserveDemoOrderCancellationApproval(input, expectedMode);

    const approval = {
        contextId: order.contextId,
        orderId: order.id,
        refundId: refund.id,
    };

    try {
        const result = await processDemoRefund(refund.id, refund.contextId);

        return {
            ...approval,
            refundStatus: result.kind === "missing" ? null : result.refund.status,
        };
    } catch (error) {
        console.error("Falha ao processar reembolso após aprovação:", {
            refundId: refund.id,
            contextId: refund.contextId,
            error,
        });

        return {
            ...approval,
            refundStatus: null,
        };
    }
}
