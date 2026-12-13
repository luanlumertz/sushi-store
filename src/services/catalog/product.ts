import "server-only";

import z from "zod";
import type { Product, ProductDetails } from "@/types/product";
import { ProductStatus, type Prisma } from "@/generated/prisma/client";
import { STORE_CONTEXT_ID } from "@/data/store-context";
import { requireStoreAdmin } from "@/lib/auth/store-admin-session";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import {
    AdminProductFilters,
    adminProductFiltersSchema,
    productInputSchema,
    productCartInputSchema,
    demoProductCartInputSchema,
    type ProductCartInput,
} from "@/schemas/product";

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
    return { contextId: STORE_CONTEXT_ID, type: "STORE", restriction: {} };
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
    restriction: Pick<Prisma.DataContextWhereInput, "users" | "demoSession">;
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
        restriction: { demoSession: { is: { id: session.id, expiresAt: { gt: new Date() } } } },
    };
}

async function getStoreProductScope(): Promise<ProductScope> {
    const admin = await requireStoreAdmin();
    return {
        contextId: STORE_CONTEXT_ID,
        type: "STORE",
        restriction: { users: { some: { id: admin.id, role: "ADMIN" } } },
    };
}

// O escopo é obtido no servidor e aplicado também ao consultar ou alterar um ID recebido do cliente.
function productScopeWhere(scope: ProductScope): Prisma.ProductWhereInput {
    return {
        contextId: scope.contextId,
        context: { type: scope.type, ...scope.restriction },
    };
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

async function createProduct(scope: ProductScope, data: unknown): Promise<{ id: string }> {
    const input = productInputSchema.parse(data);
    const category = await requireCategory(input.categoryId);
    const { prisma } = await import("@/lib/prisma");
    return prisma.product.create({
        data: {
            name: input.name,
            description: input.description,
            image: input.image,
            priceInCents: input.priceInCents,
            status: "DRAFT",
            isAvailable: true,
            category: { connect: { id: category.id } },
            context: {
                connect: {
                    id_type: { id: scope.contextId, type: scope.type },
                    ...scope.restriction,
                },
            },
        },
        select: { id: true },
    });
}

async function updateProduct(scope: ProductScope, productId: string, data: unknown): Promise<void> {
    const id = z.uuid().parse(productId);
    const input = productInputSchema.parse(data);
    const category = await requireCategory(input.categoryId);
    const { prisma } = await import("@/lib/prisma");
    const result = await prisma.product.updateMany({
        where: { ...productScopeWhere(scope), id },
        data: {
            name: input.name,
            description: input.description,
            image: input.image,
            priceInCents: input.priceInCents,
            categoryId: category.id,
        },
    });
    if (result.count !== 1) throw new Error("Não foi possível atualizar este produto.");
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

export async function createDemoProduct(data: unknown): Promise<{ id: string }> {
    return createProduct(await getDemoProductScope(), data);
}

export async function updateDemoProduct(productId: string, data: unknown): Promise<void> {
    return updateProduct(await getDemoProductScope(), productId, data);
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

export async function createStoreProduct(data: unknown): Promise<{ id: string }> {
    return createProduct(await getStoreProductScope(), data);
}

export async function updateStoreProduct(productId: string, data: unknown): Promise<void> {
    return updateProduct(await getStoreProductScope(), productId, data);
}
