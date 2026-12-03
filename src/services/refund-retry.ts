import "server-only";

import { getCurrentDemoSession } from "@/lib/demo-session-cookie";
import { retryDemoRefundInputSchema } from "@/schemas/refund";
import { Prisma } from "@/generated/prisma/client";
import { getStripe } from "@/lib/stripe";
import {
    getDemoRefundForProcessing,
    getDemoRefundStatusFromStripe,
    validateDemoRefundParams,
    validateStripeRefundForDemo,
} from "@/services/refund";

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
