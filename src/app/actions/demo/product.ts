"use server";

import { ProductStatus } from "@/generated/prisma/enums";
import { ProductInput } from "@/schemas/product";
import {
    createDemoProduct,
    setDemoProductAvailability,
    setDemoProductStatus,
    updateDemoProduct,
} from "@/services/catalog/product";
import { revalidatePath } from "next/cache";

function revalidateDemoProductPaths(productId: string) {
    revalidatePath("/demo/admin/produtos");
    revalidatePath("/demo");
    revalidatePath(`/demo/produtos/${productId}`);
    revalidatePath(`/demo/admin/produtos/${productId}/editar`);
}

export async function setDemoProductAvailabilityAction(
    productId: string,
    isAvailable: boolean,
): Promise<void> {
    await setDemoProductAvailability(productId, isAvailable);

    revalidateDemoProductPaths(productId);
}

export async function setDemoProductStatusAction(
    productId: string,
    status: ProductStatus,
): Promise<void> {
    await setDemoProductStatus(productId, status);

    revalidateDemoProductPaths(productId);
}

export async function createDemoProductAction(
    contextId: string,
    data: ProductInput,
    upload: FormData,
) {
    const product = await createDemoProduct(contextId, data, upload);
    if (product.ok) revalidateDemoProductPaths(product.id);
    return product;
}

export async function updateDemoProductAction(
    contextId: string,
    productId: string,
    data: ProductInput,
    upload: FormData,
) {
    const product = await updateDemoProduct(contextId, productId, data, upload);
    if (product.ok) revalidateDemoProductPaths(product.id);
    return product;
}
