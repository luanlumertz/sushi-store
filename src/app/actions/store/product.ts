"use server";

import { revalidatePath } from "next/cache";
import type { ProductStatus } from "@/generated/prisma/enums";
import type { ProductInput } from "@/schemas/product";
import {
    createStoreProduct,
    setStoreProductAvailability,
    setStoreProductStatus,
    updateStoreProduct,
} from "@/services/catalog/product";

function revalidateStoreProductPaths(productId?: string) {
    revalidatePath("/");
    revalidatePath("/admin/produtos");
    if (productId) {
        revalidatePath(`/admin/produtos/${productId}/editar`);
        revalidatePath(`/produtos/${productId}`);
    }
}

export async function createStoreProductAction(data: ProductInput, upload: FormData) {
    const product = await createStoreProduct(data, upload);
    if (product.ok) revalidateStoreProductPaths(product.id);
    return product;
}

export async function updateStoreProductAction(
    productId: string,
    data: ProductInput,
    upload: FormData,
) {
    const product = await updateStoreProduct(productId, data, upload);
    if (product.ok) revalidateStoreProductPaths(product.id);
    return product;
}

export async function setStoreProductAvailabilityAction(
    productId: string,
    isAvailable: boolean,
): Promise<void> {
    await setStoreProductAvailability(productId, isAvailable);
    revalidateStoreProductPaths(productId);
}

export async function setStoreProductStatusAction(
    productId: string,
    status: ProductStatus,
): Promise<void> {
    await setStoreProductStatus(productId, status);
    revalidateStoreProductPaths(productId);
}
