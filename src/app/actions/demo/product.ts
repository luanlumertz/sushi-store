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

export async function createDemoProductAction(data: ProductInput): Promise<{ id: string }> {
    const product = await createDemoProduct(data);

    revalidateDemoProductPaths(product.id);

    return product;
}

export async function updateDemoProductAction(
    productId: string,
    data: ProductInput,
): Promise<void> {
    await updateDemoProduct(productId, data);

    revalidateDemoProductPaths(productId);
}
