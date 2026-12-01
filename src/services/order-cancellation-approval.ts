import "server-only";

import {
    getCurrentDemoCancellationRequestForDecision,
    prepareDemoOrderCancellationDecision,
} from "@/services/order-cancellation-request";
import { getStripe } from "@/lib/stripe";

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

export async function prepareDemoOrderCancellationApproval(input: unknown) {
    const prepared = await prepareDemoOrderCancellationDecision(input);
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
