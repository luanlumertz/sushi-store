import { z } from "zod";

const filterPriceSchema = z
    .int32({ error: "Informe um valor válido em reais, com até duas casas decimais." })
    .nonnegative({ error: "O valor deve ser maior ou igual a zero." })
    .optional();

export const priceRangeSchema = z
    .object({
        minPriceInCents: filterPriceSchema,
        maxPriceInCents: filterPriceSchema,
    })
    .refine(
        ({ minPriceInCents, maxPriceInCents }) =>
            minPriceInCents === undefined ||
            maxPriceInCents === undefined ||
            minPriceInCents <= maxPriceInCents,
        {
            path: ["maxPriceInCents"],
            error: "O valor máximo deve ser maior ou igual ao valor mínimo.",
        },
    );
