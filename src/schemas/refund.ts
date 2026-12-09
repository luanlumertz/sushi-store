import { z } from "zod";
import { advanceOrderInputSchema } from "@/schemas/order";

export const refundMetadataSchema = z
    .object({
        contextId: z.uuid(),
        orderId: z.uuid(),
        paymentId: z.uuid(),
        cancellationRequestId: z.uuid(),
        refundId: z.uuid(),
    })
    .strict();

export const stripeRefundParamsSchema = z
    .object({
        payment_intent: z.string().startsWith("pi_").min(4),
        amount: z.int32().positive(),
        reason: z.literal("requested_by_customer"),
        metadata: refundMetadataSchema,
    })
    .strict();

export const resumeDemoRefundInputSchema = advanceOrderInputSchema.extend({
    refundId: z.uuid({
        error: "Tentativa de reembolso inválida.",
    }),
});

export const retryDemoRefundInputSchema = resumeDemoRefundInputSchema;

export type RetryDemoRefundInput = z.infer<typeof retryDemoRefundInputSchema>;
export type ResumeDemoRefundInput = z.infer<typeof resumeDemoRefundInputSchema>;
export type StripeRefundParams = z.infer<typeof stripeRefundParamsSchema>;
