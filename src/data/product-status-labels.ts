import type { ProductStatus } from "@/generated/prisma/enums";

export const productStatusLabels = {
    DRAFT: "Rascunho",
    PUBLISHED: "Publicado",
    ARCHIVED: "Arquivado",
} satisfies Record<ProductStatus, string>;
