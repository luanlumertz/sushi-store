import "server-only";

import z from "zod";
import type { Product, ProductDetails } from "@/types/product";
import { ProductStatus, type Prisma } from "@/generated/prisma/client";
import { STORE_CONTEXT_ID } from "@/data/store-context";
import { requireStoreAdmin } from "@/lib/auth/store-admin-session";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { runSerializableTransaction } from "@/lib/prisma-transaction";
import {
    AdminProductFilters,
    adminProductFiltersSchema,
    productInputSchema,
    productCartInputSchema,
    demoProductCartInputSchema,
    type ProductCartInput,
    type ProductSaveResult,
} from "@/schemas/product";
import {
    attachProductPhoto,
    ProductPhotoError,
    scheduleReplacedProductPhotoCleanup,
    stageProductPhoto,
} from "./product-photo";

const catalogProductSelect = {
    id: true,
    name: true,
    image: true,
    priceInCents: true,
    category: { select: { slug: true } },
} satisfies Prisma.ProductSelect;

const catalogNameCollator = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });

function toCartProduct(
    product: Prisma.ProductGetPayload<{ select: typeof catalogProductSelect }>,
): Product {
    return {
        id: product.id,
        category: product.category.slug,
        name: product.name,
        image: product.image,
        priceInCents: product.priceInCents,
    };
}

function getStoreCatalogScope(): ProductScope {
    return { contextId: STORE_CONTEXT_ID, type: "STORE" };
}

async function getPublishedProducts(scope: ProductScope): Promise<Product[]> {
    // Adia a criação do Client para não exigir DATABASE_URL ao carregar o módulo.
    const { prisma } = await import("@/lib/prisma");

    const products = await prisma.product.findMany({
        where: {
            ...productScopeWhere(scope),
            status: "PUBLISHED",
            isAvailable: true,
        },
        select: catalogProductSelect,
    });

    return products
        .map(toCartProduct)
        .sort(
            (left, right) =>
                catalogNameCollator.compare(left.name, right.name) ||
                left.id.localeCompare(right.id),
        );
}

export async function getStoreProducts(): Promise<Product[]> {
    return getPublishedProducts(getStoreCatalogScope());
}

export async function getDemoProducts(expectedContextId?: string): Promise<Product[]> {
    return getPublishedProducts(await getDemoProductScope(expectedContextId));
}

type ProductScope = {
    contextId: string;
    type: "STORE" | "DEMO";
    adminId?: string;
    demoSessionId?: string;
};

async function getDemoProductScope(expectedContextId?: string): Promise<ProductScope> {
    const session = await getCurrentDemoSession();
    if (!session) throw new Error("Nenhuma sessão Demo válida encontrada.");
    if (
        expectedContextId !== undefined &&
        session.contextId !== z.uuid().parse(expectedContextId)
    ) {
        throw new Error("A demonstração mudou. Atualize a página antes de continuar.");
    }
    return {
        contextId: session.contextId,
        type: "DEMO",
        demoSessionId: session.id,
    };
}

async function getStoreProductScope(): Promise<ProductScope> {
    const admin = await requireStoreAdmin();
    return {
        contextId: STORE_CONTEXT_ID,
        type: "STORE",
        adminId: admin.id,
    };
}

// O escopo é obtido no servidor e aplicado também ao consultar ou alterar um ID recebido do cliente.
function productContextWhere(scope: ProductScope): Prisma.DataContextWhereInput {
    return {
        type: scope.type,
        users: scope.adminId ? { some: { id: scope.adminId, role: "ADMIN" } } : undefined,
        demoSession: scope.demoSessionId
            ? { is: { id: scope.demoSessionId, expiresAt: { gt: new Date() } } }
            : undefined,
    };
}

function productScopeWhere(scope: ProductScope): Prisma.ProductWhereInput {
    return { contextId: scope.contextId, context: productContextWhere(scope) };
}

async function readProductDetails(
    scope: ProductScope,
    productId: string,
): Promise<ProductDetails | null> {
    const id = z.uuid().safeParse(productId);
    if (!id.success) return null;
    const { prisma } = await import("@/lib/prisma");
    const product = await prisma.product.findFirst({
        where: { ...productScopeWhere(scope), id: id.data, status: "PUBLISHED" },
        select: {
            ...catalogProductSelect,
            contextId: true,
            description: true,
            isAvailable: true,
            category: { select: { slug: true, name: true } },
        },
    });
    return product
        ? {
              ...toCartProduct(product),
              contextId: product.contextId,
              description: product.description,
              isAvailable: product.isAvailable,
              categoryName: product.category.name,
          }
        : null;
}

async function readProductForCart(scope: ProductScope, input: ProductCartInput): Promise<Product> {
    const product = await readProductDetails(scope, input.productId);
    if (!product || !product.isAvailable || product.priceInCents <= 0) {
        throw new Error("O produto não está mais disponível. Atualize o cardápio.");
    }
    if (!Number.isSafeInteger(product.priceInCents * input.quantity)) {
        throw new Error("Escolha uma quantidade menor para adicionar ao carrinho.");
    }
    return {
        id: product.id,
        category: product.category,
        name: product.name,
        image: product.image,
        priceInCents: product.priceInCents,
    };
}

export async function getStoreProductDetails(productId: string) {
    return readProductDetails(getStoreCatalogScope(), productId);
}

export async function getDemoProductDetails(productId: string, expectedContextId: string) {
    return readProductDetails(await getDemoProductScope(expectedContextId), productId);
}

export async function getStoreProductForCart(input: unknown) {
    return readProductForCart(getStoreCatalogScope(), productCartInputSchema.parse(input));
}

export async function getDemoProductForCart(input: unknown) {
    const data = demoProductCartInputSchema.parse(input);
    return readProductForCart(await getDemoProductScope(data.contextId), data);
}

const adminProductSelect = {
    id: true,
    name: true,
    description: true,
    image: true,
    priceInCents: true,
    status: true,
    isAvailable: true,
    category: { select: { id: true, name: true, slug: true } },
} satisfies Prisma.ProductSelect;

export type AdminProduct = Prisma.ProductGetPayload<{ select: typeof adminProductSelect }>;

async function getAdminProducts(scope: ProductScope, filters: AdminProductFilters) {
    const input = adminProductFiltersSchema.parse(filters);
    const { prisma } = await import("@/lib/prisma");
    return prisma.product.findMany({
        where: {
            ...productScopeWhere(scope),
            categoryId: input.categoryId,
            isAvailable: input.isAvailable,
            status: input.status,
            priceInCents: { gte: input.minPriceInCents, lte: input.maxPriceInCents },
            name: input.search ? { contains: input.search, mode: "insensitive" } : undefined,
        },
        select: adminProductSelect,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    });
}

async function getAdminProductById(scope: ProductScope, productId: string) {
    const id = z.uuid().safeParse(productId);
    if (!id.success) return null;
    const { prisma } = await import("@/lib/prisma");
    return prisma.product.findFirst({
        where: { ...productScopeWhere(scope), id: id.data },
        select: adminProductSelect,
    });
}

const productAvailabilitySchema = z.object({ productId: z.uuid(), isAvailable: z.boolean() });
const productStatusSchema = z.object({ productId: z.uuid(), status: z.enum(ProductStatus) });

async function setProductAvailability(
    scope: ProductScope,
    productId: string,
    isAvailable: boolean,
) {
    const input = productAvailabilitySchema.parse({ productId, isAvailable });
    const { prisma } = await import("@/lib/prisma");
    const result = await prisma.product.updateMany({
        where: { ...productScopeWhere(scope), id: input.productId },
        data: { isAvailable: input.isAvailable },
    });
    if (result.count !== 1)
        throw new Error("Não foi possível alterar a disponibilidade deste produto.");
}

async function setProductStatus(scope: ProductScope, productId: string, status: ProductStatus) {
    const input = productStatusSchema.parse({ productId, status });
    const { prisma } = await import("@/lib/prisma");
    const result = await prisma.product.updateMany({
        where: { ...productScopeWhere(scope), id: input.productId },
        data: { status: input.status },
    });
    if (result.count !== 1) throw new Error("Não foi possível alterar o estado deste produto.");
}

async function requireCategory(categoryId: string) {
    const { prisma } = await import("@/lib/prisma");
    const category = await prisma.category.findUnique({
        where: { id: categoryId },
        select: { id: true },
    });
    if (!category) throw new Error("Categoria não encontrada.");
    return category;
}

async function saveProduct(
    scope: ProductScope,
    data: unknown,
    upload: FormData,
    productId?: string,
): Promise<ProductSaveResult> {
    const id = productId === undefined ? undefined : z.uuid().parse(productId);
    const input = productInputSchema.parse(data);
    await requireCategory(input.categoryId);
    if (id && !(await getAdminProductById(scope, id))) {
        throw new Error("Produto não encontrado.");
    }

    function contextKey(): Prisma.DataContextWhereUniqueInput {
        return { ...productContextWhere(scope), id: scope.contextId };
    }

    try {
        const photoId = await stageProductPhoto(contextKey(), scope.type, upload, !id);
        const savedId = await runSerializableTransaction(async (tx) => {
            const image = photoId
                ? await attachProductPhoto(tx, photoId, scope.contextId)
                : undefined;

            if (!id) {
                if (!image) throw new ProductPhotoError("Escolha uma fotografia.");
                const { categoryId, ...fields } = input;
                const product = await tx.product.create({
                    data: {
                        ...fields,
                        image,
                        category: { connect: { id: categoryId } },
                        context: { connect: contextKey() },
                    },
                    select: { id: true },
                });
                return product.id;
            }

            const where = { ...productScopeWhere(scope), id };
            const previous = await tx.product.findFirst({ where, select: { image: true } });
            if (!previous) throw new Error("Produto não encontrado.");
            const updated = await tx.product.updateMany({ where, data: { ...input, image } });
            if (updated.count !== 1) throw new Error("Não foi possível atualizar este produto.");

            if (image)
                await scheduleReplacedProductPhotoCleanup(tx, previous.image, scope.contextId);
            return id;
        });
        return { ok: true, id: savedId };
    } catch (error) {
        if (error instanceof ProductPhotoError) return { ok: false, message: error.message };
        throw error;
    }
}

export async function getDemoAdminProducts(filters: AdminProductFilters = {}) {
    return getAdminProducts(await getDemoProductScope(), filters);
}

export async function getDemoAdminProductById(productId: string) {
    return getAdminProductById(await getDemoProductScope(), productId);
}

export async function setDemoProductAvailability(
    productId: string,
    isAvailable: boolean,
): Promise<void> {
    return setProductAvailability(await getDemoProductScope(), productId, isAvailable);
}

export async function setDemoProductStatus(
    productId: string,
    status: ProductStatus,
): Promise<void> {
    return setProductStatus(await getDemoProductScope(), productId, status);
}

export async function createDemoProduct(contextId: string, data: unknown, upload: FormData) {
    return saveProduct(await getDemoProductScope(contextId), data, upload);
}

export async function updateDemoProduct(
    contextId: string,
    productId: string,
    data: unknown,
    upload: FormData,
) {
    return saveProduct(await getDemoProductScope(contextId), data, upload, productId);
}

export async function getStoreAdminProducts(filters: AdminProductFilters = {}) {
    return getAdminProducts(await getStoreProductScope(), filters);
}

export async function getStoreAdminProductById(productId: string) {
    return getAdminProductById(await getStoreProductScope(), productId);
}

export async function setStoreProductAvailability(
    productId: string,
    isAvailable: boolean,
): Promise<void> {
    return setProductAvailability(await getStoreProductScope(), productId, isAvailable);
}

export async function setStoreProductStatus(
    productId: string,
    status: ProductStatus,
): Promise<void> {
    return setProductStatus(await getStoreProductScope(), productId, status);
}

export async function createStoreProduct(data: unknown, upload: FormData) {
    return saveProduct(await getStoreProductScope(), data, upload);
}

export async function updateStoreProduct(productId: string, data: unknown, upload: FormData) {
    return saveProduct(await getStoreProductScope(), data, upload, productId);
}
