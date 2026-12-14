import z from "zod";
import { productImages } from "@/data/product-images";
import { ProductStatus } from "@/generated/prisma/enums";
import { getProductPhotoId } from "@/rules/product-photo";
import { priceRangeSchema } from "@/schemas/price-range";

export const productInputSchema = z.object({
    name: z
        .string({ error: "Informe o nome do produto." })
        .trim()
        .min(2, { error: "O nome deve ter pelo menos 2 caracteres." })
        .max(100, { error: "O nome deve ter no máximo 100 caracteres." }),

    description: z
        .string({ error: "Informe a descrição do produto." })
        .trim()
        .min(1, { error: "Preencha a descrição do produto." })
        .max(1000, { error: "A descrição deve ter no máximo 1.000 caracteres." }),

    categoryId: z.uuid({ error: "Selecione uma categoria válida." }),

    priceInCents: z
        .int32({ error: "Informe um preço inteiro em centavos, dentro do limite permitido." })
        .positive({ error: "O preço deve ser maior que zero." }),
});

export const productImageSourceSchema = z
    .string()
    .refine(
        (value) =>
            !!getProductPhotoId(value) || productImages.some((option) => option.src === value),
        { error: "Fotografia do produto inválida." },
    );

export const adminProductFiltersSchema = priceRangeSchema.safeExtend({
    categoryId: z.uuid({ error: "Selecione uma categoria válida." }).optional(),

    isAvailable: z.boolean({ error: "Selecione uma disponibilidade válida." }).optional(),

    status: z.enum(ProductStatus, { error: "Selecione um status válido." }).optional(),

    search: z
        .string({ error: "Informe um termo de busca válido." })
        .trim()
        .max(100, { error: "A busca deve ter no máximo 100 caracteres." })
        .optional(),
});

export type AdminProductFilters = z.infer<typeof adminProductFiltersSchema>;
export type ProductInput = z.infer<typeof productInputSchema>;
export type ProductSaveResult = { ok: true; id: string } | { ok: false; message: string };

export const productQuantitySchema = z
    .number({ error: "Informe uma quantidade válida." })
    .int({ error: "Informe uma quantidade inteira." })
    .positive({ error: "A quantidade deve ser maior que zero." });

export const productCartInputSchema = z.object({
    productId: z.uuid({ error: "Produto inválido." }),
    quantity: productQuantitySchema,
});

export const demoProductCartInputSchema = productCartInputSchema.extend({
    contextId: z.uuid({ error: "Contexto inválido." }),
});

export type ProductCartInput = z.infer<typeof productCartInputSchema>;
export type DemoProductCartInput = z.infer<typeof demoProductCartInputSchema>;
