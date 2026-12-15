import z from "zod";
import { coordinatesSchema } from "@/schemas/location";

export const postalCodeSchema = z
    .string()
    .trim()
    .regex(/^\d{5}-?\d{3}$/, { error: "Informe um CEP com 8 dígitos." })
    .transform((value) => value.replace("-", ""));

export const addressSchema = z.object({
    street: z.string().trim().min(2, { error: "Informe a rua." }),
    number: z.string().trim().min(1, { error: "Informe o número." }),
    complement: z.string().trim().optional(),
    district: z.string().trim().min(2, { error: "Informe o bairro." }),
    city: z.string().trim().min(2, { error: "Informe a cidade." }),
    state: z.enum(
        [
            "ac",
            "al",
            "ap",
            "am",
            "ba",
            "ce",
            "df",
            "es",
            "go",
            "ma",
            "mt",
            "ms",
            "mg",
            "pa",
            "pb",
            "pr",
            "pe",
            "pi",
            "rj",
            "rn",
            "rs",
            "ro",
            "rr",
            "sc",
            "sp",
            "se",
            "to",
        ],
        { error: "Selecione um estado válido." },
    ),
});

export type Address = z.infer<typeof addressSchema>;

export const deliveryAddressWithNumberSchema = addressSchema.extend({
    withoutNumber: z.literal(false).optional(),
    postalCode: postalCodeSchema.optional(),
});

export const deliveryReferenceSchema = z
    .string()
    .trim()
    .min(3, {
        error: "Informe um ponto de referência para a entrega.",
    })
    .max(200, { error: "Use até 200 caracteres no ponto de referência." });

export const deliveryAddressWithoutNumberSchema = deliveryAddressWithNumberSchema
    .omit({ number: true })
    .extend({
        withoutNumber: z.literal(true),
        reference: deliveryReferenceSchema,
        pin: coordinatesSchema,
    });

export const deliveryAddressSchema = z.union([
    deliveryAddressWithNumberSchema,
    deliveryAddressWithoutNumberSchema,
]);

export type DeliveryAddress = z.infer<typeof deliveryAddressSchema>;
export type DeliveryAddressWithoutNumber = z.infer<typeof deliveryAddressWithoutNumberSchema>;

export const deliveryPinAddressDraftSchema = z.object({
    street: z.string().trim().max(150).optional(),
    district: z.string().trim().max(100).optional(),
    city: z.string().trim().max(100).optional(),
    state: addressSchema.shape.state.optional(),
    postalCode: postalCodeSchema.optional(),
});

export type DeliveryPinAddressDraft = z.infer<typeof deliveryPinAddressDraftSchema>;
