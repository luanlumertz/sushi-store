import z from "zod";
import { deliveryAddressSchema } from "@/schemas/address";

const checkoutCartItemSchema = z.object({
    productId: z.uuid({ error: "Produto inválido." }),
    quantity: z.number().int().positive(),
    notes: z.string().trim().default(""),
});

export const checkoutCartInputSchema = z.object({
    items: z
        .array(checkoutCartItemSchema)
        .min(1, { error: "Adicione produtos ao carrinho para continuar." })
        .refine((items) => new Set(items.map((item) => item.productId)).size === items.length, {
            error: "O carrinho contém produtos repetidos.",
        }),
});

export const checkoutCustomerSchema = z.object({
    name: z.string().trim().min(2, { error: "Informe seu nome." }),
});

export const checkoutFulfillmentTypeSchema = z.enum(["DELIVERY", "PICKUP"], {
    error: "Escolha entrega ou retirada.",
});

const pickupSchema = z.object({ fulfillmentType: z.literal("PICKUP") });

export const checkoutFulfillmentSchema = z.discriminatedUnion("fulfillmentType", [
    z.object({
        fulfillmentType: z.literal("DELIVERY"),
        address: deliveryAddressSchema,
    }),

    pickupSchema,
]);

export const checkoutReviewInputSchema = checkoutCartInputSchema.extend({
    customer: checkoutCustomerSchema,
    fulfillment: checkoutFulfillmentSchema,
});

export const checkoutReviewRequestSchema = checkoutReviewInputSchema.extend({
    contextId: z.uuid(),
    fulfillment: z.discriminatedUnion("fulfillmentType", [
        pickupSchema,
        z.object({
            fulfillmentType: z.literal("DELIVERY"),
            destination: z.discriminatedUnion("type", [
                z.object({ type: z.literal("saved"), addressId: z.uuid(), userId: z.uuid() }),
                z.object({
                    type: z.literal("manual"),
                    address: deliveryAddressSchema,
                    saveForUserId: z.uuid().optional(),
                }),
            ]),
        }),
    ]),
});

export type CheckoutReviewInput = z.infer<typeof checkoutReviewInputSchema>;
export type CheckoutReviewRequest = z.infer<typeof checkoutReviewRequestSchema>;
export type CheckoutDeliveryDestination = Extract<
    CheckoutReviewRequest["fulfillment"],
    { fulfillmentType: "DELIVERY" }
>["destination"];
export type CheckoutFulfillment = z.infer<typeof checkoutFulfillmentSchema>;

export type CheckoutCustomer = z.infer<typeof checkoutCustomerSchema>;
export type CheckoutFulfillmentType = z.infer<typeof checkoutFulfillmentTypeSchema>;
export type CheckoutCartInput = z.infer<typeof checkoutCartInputSchema>;
