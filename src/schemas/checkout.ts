import z from "zod";
import { addressSchema } from "@/schemas/address";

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

export const checkoutFulfillmentSchema = z.discriminatedUnion("fulfillmentType", [
    z.object({
        fulfillmentType: z.literal("DELIVERY"),
        address: addressSchema,
    }),

    z.object({
        fulfillmentType: z.literal("PICKUP"),
    }),
]);

export const checkoutReviewInputSchema = checkoutCartInputSchema.extend({
    customer: checkoutCustomerSchema,
    fulfillment: checkoutFulfillmentSchema,
});

export type CheckoutReviewInput = z.infer<typeof checkoutReviewInputSchema>;
export type CheckoutFulfillment = z.infer<typeof checkoutFulfillmentSchema>;

export type CheckoutCustomer = z.infer<typeof checkoutCustomerSchema>;
export type CheckoutFulfillmentType = z.infer<typeof checkoutFulfillmentTypeSchema>;
export type CheckoutCartInput = z.infer<typeof checkoutCartInputSchema>;
