import "server-only";

import type { Payment, Refund } from "@/generated/prisma/client";
import { getStripe } from "@/lib/stripe/client";
import { stripeRefundParamsSchema } from "@/schemas/refund";

type RefundPayment = Pick<
    Payment,
    "id" | "contextId" | "orderId" | "currency" | "amountInCents"
> & {
    stripePaymentIntentId: string;
};

export async function getValidatedDemoRefundCharge(
    payment: RefundPayment,
    messages: { paymentIntent: string; charge: string },
) {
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
        throw new Error(messages.paymentIntent);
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
        throw new Error(messages.charge);
    }

    return { paymentIntent, charge };
}

export async function assertNoBlockingDemoRefunds(
    payment: Pick<RefundPayment, "stripePaymentIntentId" | "currency">,
    errorMessage: string,
) {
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
            throw new Error(errorMessage);
        }
    }
}

type RefundDetails = Pick<
    Refund,
    | "stripePaymentIntentId"
    | "amountInCents"
    | "contextId"
    | "orderId"
    | "paymentId"
    | "cancellationRequestId"
>;

export function buildDemoRefundParams(details: RefundDetails, refundId: string) {
    return stripeRefundParamsSchema.parse({
        payment_intent: details.stripePaymentIntentId,
        amount: details.amountInCents,
        reason: "requested_by_customer",
        metadata: {
            contextId: details.contextId,
            orderId: details.orderId,
            paymentId: details.paymentId,
            cancellationRequestId: details.cancellationRequestId,
            refundId,
        },
    });
}
