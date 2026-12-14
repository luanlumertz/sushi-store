import z from "zod";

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

export const deliveryAddressSchema = addressSchema.extend({
    postalCode: postalCodeSchema.optional(),
});

export type DeliveryAddress = z.infer<typeof deliveryAddressSchema>;
