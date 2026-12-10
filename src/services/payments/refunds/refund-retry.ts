import "server-only";

import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { retryDemoRefundInputSchema, stripeRefundParamsSchema } from "@/schemas/refund";
import { Prisma } from "@/generated/prisma/client";
import { getStripe } from "@/lib/stripe/client";
import {
    getDemoRefundForProcessing,
    getDemoRefundStatusFromStripe,
    processDemoRefund,
    validateDemoRefundParams,
    validateStripeRefundForDemo,
} from "@/services/payments/refunds/refund";
import { randomUUID } from "node:crypto";

export async function prepareDemoRefundRetry(input: unknown) {
    const data = retryDemoRefundInputSchema.parse(input);
    const session = await getCurrentDemoSession();

    if (!session || session.contextId !== data.contextId) {
        throw new Error("A sessão Demo é inválida ou foi alterada.");
    }

    return {
        data,
        session,
    };
}

export async function getCurrentDemoRefundForRetry(
    tx: Prisma.TransactionClient,
    prepared: Awaited<ReturnType<typeof prepareDemoRefundRetry>>,
) {
    const { data, session } = prepared;

    const activeSession = await tx.demoSession.findUnique({
        where: {
            id: session.id,
            contextId: data.contextId,
            expiresAt: { gt: new Date() },
        },
        select: { id: true },
    });

    if (!activeSession) {
        throw new Error("A sessão expirou ou a demonstração mudou.");
    }

    const refund = await getDemoRefundForProcessing(tx, data.refundId, data.contextId);

    const stripeRefundId = refund?.stripeRefundId;

    if (
        !refund ||
        refund.orderId !== data.orderId ||
        refund.payment.order.version !== data.expectedVersion ||
        refund.payment.status !== "REFUND_PENDING" ||
        refund.payment.order.paymentStatus !== "REFUND_PENDING" ||
        !["FAILED", "CANCELED"].includes(refund.status) ||
        !refund.processedAt ||
        !stripeRefundId
    ) {
        throw new Error(
            "A tentativa não permite uma nova solicitação ou o pedido mudou. Atualize os detalhes.",
        );
    }

    validateDemoRefundParams(refund);

    const history = await tx.refund.findMany({
        where: {
            paymentId: refund.paymentId,
            contextId: refund.contextId,
        },
        orderBy: { attemptNumber: "desc" },
        select: {
            id: true,
            status: true,
            attemptNumber: true,
        },
    });

    const latest = history[0];

    if (
        !latest ||
        latest.id !== refund.id ||
        history.some((attempt) => !["FAILED", "CANCELED"].includes(attempt.status))
    ) {
        throw new Error(
            "Existe uma tentativa mais recente, ativa ou confirmada para esse pagamento.",
        );
    }

    if (latest.attemptNumber >= 2_147_483_647) {
        throw new Error("O limite de tentativas de reembolso foi atingido.");
    }

    return {
        refund: {
            ...refund,
            stripeRefundId,
        },
        attemptNumber: latest.attemptNumber + 1,
    };
}

export async function getDemoStripeRefundForRetry(
    state: Awaited<ReturnType<typeof getCurrentDemoRefundForRetry>>,
) {
    const { refund } = state;

    const stripeRefund = await getStripe().refunds.retrieve(refund.stripeRefundId);

    validateStripeRefundForDemo(refund, stripeRefund);

    const status = getDemoRefundStatusFromStripe(stripeRefund.status);

    if (!["FAILED", "CANCELED"].includes(status) || status !== refund.status) {
        throw new Error(
            "O estado do reembolso no Stripe não permite uma nova tentativa ou mudou. Atualize os detalhes.",
        );
    }

    return stripeRefund;
}

export async function assertNoBlockingDemoRefundsForRetry(
    state: Awaited<ReturnType<typeof getCurrentDemoRefundForRetry>>,
) {
    const { refund } = state;

    const refunds = getStripe().refunds.list({
        payment_intent: refund.stripePaymentIntentId,
        limit: 100,
    });

    for await (const stripeRefund of refunds) {
        const paymentIntentId =
            typeof stripeRefund.payment_intent === "string"
                ? stripeRefund.payment_intent
                : stripeRefund.payment_intent?.id;

        if (
            paymentIntentId !== refund.stripePaymentIntentId ||
            stripeRefund.currency !== refund.currency
        ) {
            throw new Error("O reembolso retornado não corresponde ao pagamento deste pedido.");
        }

        if (!["failed", "canceled"].includes(stripeRefund.status ?? "")) {
            throw new Error("O pagamento possui um reembolso que impede uma nova tentativa.");
        }
    }
}

export async function getDemoPaymentIntentForRefundRetry(
    state: Awaited<ReturnType<typeof getCurrentDemoRefundForRetry>>,
) {
    const { refund } = state;
    const { payment } = refund;

    const paymentIntent = await getStripe().paymentIntents.retrieve(refund.stripePaymentIntentId, {
        expand: ["latest_charge"],
    });

    if (
        paymentIntent.id !== refund.stripePaymentIntentId ||
        paymentIntent.livemode ||
        paymentIntent.status !== "succeeded" ||
        paymentIntent.currency !== payment.currency ||
        paymentIntent.amount !== payment.amountInCents ||
        paymentIntent.amount_received !== payment.amountInCents ||
        paymentIntent.metadata.contextId !== payment.contextId ||
        paymentIntent.metadata.orderId !== payment.orderId ||
        paymentIntent.metadata.paymentId !== payment.id
    ) {
        throw new Error("O PaymentIntent não corresponde ao pagamento deste pedido.");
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
            "A situação atual da cobrança não permite uma nova tentativa de reembolso integral.",
        );
    }

    return {
        paymentIntent,
        charge,
    };
}

export async function prepareValidatedDemoRefundRetry(input: unknown) {
    const prepared = await prepareDemoRefundRetry(input);
    const { prisma } = await import("@/lib/prisma");

    const state = await getCurrentDemoRefundForRetry(prisma, prepared);

    const stripeRefund = await getDemoStripeRefundForRetry(state);

    await getDemoPaymentIntentForRefundRetry(state);
    await assertNoBlockingDemoRefundsForRetry(state);

    return {
        ...prepared,
        state,
        stripeRefund,
    };
}

export function buildDemoRefundParamsForRetry(
    state: Awaited<ReturnType<typeof getCurrentDemoRefundForRetry>>,
    newRefundId: string,
) {
    const { refund } = state;

    return stripeRefundParamsSchema.parse({
        payment_intent: refund.stripePaymentIntentId,
        amount: refund.amountInCents,
        reason: "requested_by_customer",
        metadata: {
            contextId: refund.contextId,
            orderId: refund.orderId,
            paymentId: refund.paymentId,
            cancellationRequestId: refund.cancellationRequestId,
            refundId: newRefundId,
        },
    });
}

export async function getCurrentDemoStateForRefundRetry(
    tx: Prisma.TransactionClient,
    prepared: Awaited<ReturnType<typeof prepareValidatedDemoRefundRetry>>,
) {
    const current = await getCurrentDemoRefundForRetry(tx, prepared);
    const { refund } = current;
    const previous = prepared.state.refund;

    if (
        current.attemptNumber !== prepared.state.attemptNumber ||
        refund.status !== previous.status ||
        refund.stripeRefundId !== previous.stripeRefundId ||
        refund.stripePaymentIntentId !== previous.stripePaymentIntentId ||
        refund.paymentId !== previous.paymentId ||
        refund.cancellationRequestId !== previous.cancellationRequestId ||
        refund.amountInCents !== previous.amountInCents ||
        refund.currency !== previous.currency ||
        refund.updatedAt.getTime() !== previous.updatedAt.getTime() ||
        refund.payment.updatedAt.getTime() !== previous.payment.updatedAt.getTime()
    ) {
        throw new Error(
            "Os dados do reembolso mudaram durante a operação. Atualize os detalhes do pedido.",
        );
    }

    validateStripeRefundForDemo(refund, prepared.stripeRefund);

    const stripeStatus = getDemoRefundStatusFromStripe(prepared.stripeRefund.status);

    if (stripeStatus !== refund.status) {
        throw new Error("O resultado confirmado no Stripe não corresponde à tentativa atual.");
    }

    return current;
}

export async function applyDemoRefundRetry(
    tx: Prisma.TransactionClient,
    prepared: Awaited<ReturnType<typeof prepareValidatedDemoRefundRetry>>,
) {
    const state = await getCurrentDemoStateForRefundRetry(tx, prepared);
    const previous = state.refund;
    const previousOrder = previous.payment.order;

    const newRefundId = randomUUID();
    const refundParams = buildDemoRefundParamsForRetry(state, newRefundId);

    const order = await tx.order.update({
        where: {
            id_contextId: {
                id: previousOrder.id,
                contextId: previousOrder.contextId,
            },
            version: previousOrder.version,
            status: "CANCELLED",
            paymentStatus: "REFUND_PENDING",
            context: {
                type: "DEMO",
                demoSession: {
                    is: {
                        id: prepared.session.id,
                        expiresAt: { gt: new Date() },
                    },
                },
            },
        },
        data: {
            version: { increment: 1 },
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
            id: newRefundId,
            orderId: order.id,
            contextId: order.contextId,
            paymentId: previous.paymentId,
            cancellationRequestId: previous.cancellationRequestId,
            attemptNumber: state.attemptNumber,
            status: "PENDING",
            amountInCents: previous.amountInCents,
            currency: previous.currency,
            livemode: false,
            refundParams,
            stripePaymentIntentId: previous.stripePaymentIntentId,
        },
    });

    return {
        order,
        refund,
    };
}

export async function reserveDemoRefundRetry(input: unknown) {
    const prepared = await prepareValidatedDemoRefundRetry(input);
    const { prisma } = await import("@/lib/prisma");
    const maxAttempts = 3;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
            return await prisma.$transaction((tx) => applyDemoRefundRetry(tx, prepared), {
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

    throw new Error("Não foi possível reservar a nova tentativa de reembolso.");
}

export async function retryDemoRefund(input: unknown) {
    const { order, refund } = await reserveDemoRefundRetry(input);

    const reservation = {
        contextId: order.contextId,
        orderId: order.id,
        refundId: refund.id,
    };

    try {
        const result = await processDemoRefund(refund.id, refund.contextId);

        return {
            ...reservation,
            refundStatus: result.kind === "missing" ? null : result.refund.status,
        };
    } catch (error) {
        console.error("Falha ao processar nova tentativa de reembolso:", {
            refundId: refund.id,
            contextId: refund.contextId,
            error,
        });

        return {
            ...reservation,
            refundStatus: null,
        };
    }
}
