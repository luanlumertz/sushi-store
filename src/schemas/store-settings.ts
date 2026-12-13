import z from "zod";
import { calculateDeliveryFee } from "@/rules/calculate-delivery-fee";
import { addressSchema } from "@/schemas/address";

export const postalCodeSchema = z
    .string()
    .trim()
    .regex(/^\d{5}-?\d{3}$/, { error: "Informe um CEP com 8 dígitos." })
    .transform((value) => value.replace("-", ""));

export const storeLocationInputSchema = addressSchema.extend({
    postalCode: postalCodeSchema.optional(),
});

const moneySchema = z
    .int32({ error: "Informe um valor válido dentro do limite permitido." })
    .nonnegative({ error: "O valor não pode ser negativo." });
const distanceSchema = z
    .int32({ error: "Informe uma distância válida dentro do limite permitido." })
    .nonnegative({ error: "A distância não pode ser negativa." });
const MAX_DELIVERY_FEE_IN_CENTS = 2_147_483_647;

export const storeSettingsInputSchema = z.object({
    name: z
        .string({ error: "Informe o nome do restaurante." })
        .trim()
        .min(2, { error: "O nome deve ter pelo menos 2 caracteres." })
        .max(100, { error: "O nome deve ter no máximo 100 caracteres." }),
    isOpen: z.boolean({ error: "Informe se o restaurante está aberto." }),
});

export const deliverySettingsInputSchema = z
    .object({
        deliveryBaseFeeInCents: moneySchema,
        deliveryIncludedDistanceInMeters: distanceSchema,
        deliveryExtraFeePerKmInCents: moneySchema,
        deliveryMinimumSubtotalInCents: moneySchema,
        deliveryMaxDistanceInMeters: distanceSchema.positive({
            error: "A distância máxima deve ser maior que zero.",
        }),
    })
    .superRefine((data, context) => {
        if (context.issues.length > 0) return;

        if (data.deliveryIncludedDistanceInMeters > data.deliveryMaxDistanceInMeters) {
            context.addIssue({
                code: "custom",
                path: ["deliveryIncludedDistanceInMeters"],
                message: "A distância incluída não pode ultrapassar a distância máxima de entrega.",
            });
            return;
        }

        const maximumFee = calculateDeliveryFee(data.deliveryMaxDistanceInMeters, {
            baseFeeInCents: data.deliveryBaseFeeInCents,
            includedDistanceInMeters: data.deliveryIncludedDistanceInMeters,
            extraFeePerKmInCents: data.deliveryExtraFeePerKmInCents,
            maxDistanceInMeters: data.deliveryMaxDistanceInMeters,
        });

        // O frete dos pedidos também precisa caber em um Int do banco.
        if (maximumFee > MAX_DELIVERY_FEE_IN_CENTS) {
            context.addIssue({
                code: "custom",
                path: ["deliveryExtraFeePerKmInCents"],
                message:
                    "A combinação das tarifas e do alcance gera um frete acima do limite permitido.",
            });
        }
    });

export type StoreSettingsInput = z.infer<typeof storeSettingsInputSchema>;
export type DeliverySettingsInput = z.infer<typeof deliverySettingsInputSchema>;
export type StoreLocationInput = z.infer<typeof storeLocationInputSchema>;
