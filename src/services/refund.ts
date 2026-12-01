import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { stripeRefundParamsSchema } from "@/schemas/refund";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";

export async function getDemoRefundForProcessing(
    tx: Prisma.TransactionClient,
    refundId: string,
    contextId: string,
) {
    return tx.refund.findUnique({
        where: {
            id_contextId: {
                id: refundId,
                contextId,
            },
            livemode: false,
            currency: "brl",
            cancellationRequest: {
                is: {
                    status: "APPROVED",
                    decidedAt: { not: null },
                },
            },
            payment: {
                is: {
                    order: {
                        is: {
                            status: "CANCELLED",
                            context: {
                                type: "DEMO",
                            },
                        },
                    },
                },
            },
        },
        include: {
            payment: {
                include: {
                    order: {
                        select: {
                            id: true,
                            contextId: true,
                            status: true,
                            paymentStatus: true,
                            totalInCents: true,
                            version: true,
                        },
                    },
                },
            },
            cancellationRequest: {
                select: {
                    id: true,
                    orderId: true,
                    contextId: true,
                    status: true,
                    decidedAt: true,
                },
            },
        },
    });
}

export function validateDemoRefundParams(
    refund: NonNullable<Awaited<ReturnType<typeof getDemoRefundForProcessing>>>,
) {
    const params = stripeRefundParamsSchema.parse(refund.refundParams);
    const { payment, cancellationRequest } = refund;
    const order = payment.order;

    if (
        refund.livemode ||
        refund.currency !== "brl" ||
        payment.livemode ||
        payment.currency !== refund.currency ||
        !payment.paidAt ||
        !["REFUND_PENDING", "REFUNDED"].includes(payment.status) ||
        !["REFUND_PENDING", "REFUNDED"].includes(order.paymentStatus) ||
        order.status !== "CANCELLED" ||
        cancellationRequest.status !== "APPROVED" ||
        !cancellationRequest.decidedAt ||
        refund.amountInCents !== payment.amountInCents ||
        refund.amountInCents !== order.totalInCents ||
        refund.stripePaymentIntentId !== payment.stripePaymentIntentId ||
        params.payment_intent !== refund.stripePaymentIntentId ||
        params.amount !== refund.amountInCents ||
        params.metadata.contextId !== refund.contextId ||
        params.metadata.orderId !== refund.orderId ||
        params.metadata.paymentId !== refund.paymentId ||
        params.metadata.cancellationRequestId !== refund.cancellationRequestId ||
        params.metadata.refundId !== refund.id
    ) {
        throw new Error("Os dados da tentativa de reembolso estão inconsistentes.");
    }

    return params;
}

export function validateStripeRefundForDemo(
    refund: NonNullable<Awaited<ReturnType<typeof getDemoRefundForProcessing>>>,
    stripeRefund: Stripe.Refund,
) {
    const params = validateDemoRefundParams(refund);

    const paymentIntentId =
        typeof stripeRefund.payment_intent === "string"
            ? stripeRefund.payment_intent
            : stripeRefund.payment_intent?.id;

    const knownStatus = ["pending", "requires_action", "succeeded", "failed", "canceled"].includes(
        stripeRefund.status ?? "",
    );

    if (
        stripeRefund.object !== "refund" ||
        (refund.stripeRefundId !== null && stripeRefund.id !== refund.stripeRefundId) ||
        paymentIntentId !== params.payment_intent ||
        stripeRefund.currency !== refund.currency ||
        stripeRefund.amount !== params.amount ||
        stripeRefund.reason !== params.reason ||
        stripeRefund.metadata?.contextId !== params.metadata.contextId ||
        stripeRefund.metadata?.orderId !== params.metadata.orderId ||
        stripeRefund.metadata?.paymentId !== params.metadata.paymentId ||
        stripeRefund.metadata?.cancellationRequestId !== params.metadata.cancellationRequestId ||
        stripeRefund.metadata?.refundId !== params.metadata.refundId ||
        !knownStatus
    ) {
        throw new Error("O reembolso Stripe não corresponde à tentativa registrada.");
    }

    return stripeRefund;
}

export async function findExistingDemoStripeRefund(
    refund: NonNullable<Awaited<ReturnType<typeof getDemoRefundForProcessing>>>,
) {
    const params = validateDemoRefundParams(refund);
    const stripe = getStripe();

    if (refund.stripeRefundId) {
        const stripeRefund = await stripe.refunds.retrieve(refund.stripeRefundId);

        return validateStripeRefundForDemo(refund, stripeRefund);
    }

    let existing: Stripe.Refund | null = null;

    const refunds = stripe.refunds.list({
        payment_intent: params.payment_intent,
        limit: 100,
    });

    for await (const stripeRefund of refunds) {
        if (stripeRefund.metadata?.refundId === refund.id) {
            const validated = validateStripeRefundForDemo(refund, stripeRefund);

            if (existing && existing.id !== validated.id) {
                throw new Error("Mais de um reembolso foi encontrado para a mesma tentativa.");
            }

            existing = validated;
        } else if (!["failed", "canceled"].includes(stripeRefund.status ?? "")) {
            throw new Error("Existe outro reembolso ativo ou concluído para esse pagamento.");
        }
    }

    return existing;
}

export async function getOrCreateDemoStripeRefund(
    refund: NonNullable<Awaited<ReturnType<typeof getDemoRefundForProcessing>>>,
) {
    const params = validateDemoRefundParams(refund);
    const existing = await findExistingDemoStripeRefund(refund);

    if (existing) {
        return existing;
    }

    if (
        refund.status !== "PENDING" ||
        refund.processedAt !== null ||
        refund.stripeRefundId !== null ||
        refund.payment.status !== "REFUND_PENDING" ||
        refund.payment.order.paymentStatus !== "REFUND_PENDING"
    ) {
        throw new Error("A situação atual da tentativa não permite iniciar um reembolso.");
    }

    const stripeRefund = await getStripe().refunds.create(params, {
        idempotencyKey: `demo-refund:${refund.id}`,
    });

    return validateStripeRefundForDemo(refund, stripeRefund);
}
