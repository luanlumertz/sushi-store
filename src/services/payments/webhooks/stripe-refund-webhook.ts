import "server-only";

import type Stripe from "stripe";
import { z } from "zod";
import { refundMetadataSchema } from "@/schemas/refund";
import { Prisma } from "@/generated/prisma/client";
import {
    applyDemoStripeRefundResult,
    getDemoRefundForProcessing,
    validateStripeRefundForDemo,
} from "@/services/payments/refunds/refund";
import { getStripe } from "@/lib/stripe/client";

const refundEventTypeSchema = z.enum(["refund.created", "refund.updated", "refund.failed"]);

const refundWebhookObjectSchema = z.object({
    id: z.string().min(1),
    object: z.literal("refund"),
    metadata: z.record(z.string(), z.string()).nullable(),
});

const webhookMetadataSchema = z.object(refundMetadataSchema.shape);

export function getDemoRefundWebhookData(event: Stripe.Event) {
    const eventType = refundEventTypeSchema.safeParse(event.type);

    if (!eventType.success || event.livemode) {
        return null;
    }

    const refund = refundWebhookObjectSchema.parse(event.data.object);
    const metadata = webhookMetadataSchema.safeParse(refund.metadata);

    if (!metadata.success) {
        return null;
    }

    return {
        eventId: event.id,
        eventType: eventType.data,
        eventCreatedAt: new Date(event.created * 1000),
        stripeRefundId: refund.id,
        ...metadata.data,
    };
}

type DemoRefundWebhookData = NonNullable<ReturnType<typeof getDemoRefundWebhookData>>;

export async function getDemoWebhookRefundRecord(
    db: Prisma.TransactionClient,
    data: DemoRefundWebhookData,
) {
    const refund = await getDemoRefundForProcessing(db, data.refundId, data.contextId);

    if (
        !refund ||
        refund.orderId !== data.orderId ||
        refund.paymentId !== data.paymentId ||
        refund.cancellationRequestId !== data.cancellationRequestId ||
        (refund.stripeRefundId !== null && refund.stripeRefundId !== data.stripeRefundId)
    ) {
        return null;
    }

    return refund;
}

export async function getDemoWebhookStripeRefund(
    data: DemoRefundWebhookData,
    refund: NonNullable<Awaited<ReturnType<typeof getDemoWebhookRefundRecord>>>,
) {
    const stripeRefund = await getStripe().refunds.retrieve(data.stripeRefundId);

    return validateStripeRefundForDemo(refund, stripeRefund);
}

export async function applyDemoRefundWebhook(
    tx: Prisma.TransactionClient,
    data: DemoRefundWebhookData,
    previousRefund: Awaited<ReturnType<typeof getDemoWebhookRefundRecord>>,
    stripeRefund: Awaited<ReturnType<typeof getDemoWebhookStripeRefund>> | null,
) {
    const recordedEvent = await tx.stripeWebhookEvent.findUnique({
        where: { id: data.eventId },
        select: { id: true },
    });

    if (recordedEvent) {
        return {
            kind: "done",
            result: "DUPLICATE",
        } as const;
    }

    const result =
        previousRefund && stripeRefund
            ? await applyDemoStripeRefundResult(tx, previousRefund, stripeRefund)
            : { kind: "missing" as const };

    if (result.kind === "retry") {
        return result;
    }

    const outcome = result.kind === "applied" ? "PROCESSED" : "IGNORED";

    await tx.stripeWebhookEvent.create({
        data: {
            id: data.eventId,
            type: data.eventType,
            objectId: data.stripeRefundId,
            livemode: false,
            contextId: data.contextId,
            orderId: data.orderId,
            paymentId: data.paymentId,
            outcome,
            eventCreatedAt: data.eventCreatedAt,
        },
    });

    return {
        kind: "done",
        result: outcome,
    } as const;
}

type DemoRefundWebhookResult = "PROCESSED" | "IGNORED" | "DUPLICATE";

export async function processDemoRefundWebhook(
    event: Stripe.Event,
): Promise<DemoRefundWebhookResult> {
    const data = getDemoRefundWebhookData(event);

    if (!data) {
        return "IGNORED";
    }

    const { prisma } = await import("@/lib/prisma");
    const maxAttempts = 3;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const recordedEvent = await prisma.stripeWebhookEvent.findUnique({
            where: { id: data.eventId },
            select: { id: true },
        });

        if (recordedEvent) {
            return "DUPLICATE";
        }

        const refund = await getDemoWebhookRefundRecord(prisma, data);

        const stripeRefund = refund ? await getDemoWebhookStripeRefund(data, refund) : null;

        try {
            const result = await prisma.$transaction(
                (tx) => applyDemoRefundWebhook(tx, data, refund, stripeRefund),
                {
                    isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
                },
            );

            if (result.kind === "retry") {
                continue;
            }

            return result.result;
        } catch (error) {
            if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
                throw error;
            }

            if (error.code === "P2002") {
                const existingEvent = await prisma.stripeWebhookEvent.findUnique({
                    where: { id: data.eventId },
                    select: { id: true },
                });

                if (existingEvent) {
                    return "DUPLICATE";
                }
            }

            if (error.code === "P2034" && attempt < maxAttempts - 1) {
                continue;
            }

            throw error;
        }
    }

    throw new Error("Não foi possível processar o evento de reembolso.");
}
