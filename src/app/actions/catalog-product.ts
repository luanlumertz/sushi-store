"use server";

import type { DemoProductCartInput, ProductCartInput } from "@/schemas/product";
import { getDemoProductForCart, getStoreProductForCart } from "@/services/catalog/product";

export async function getStoreProductForCartAction(input: ProductCartInput) {
    return getStoreProductForCart(input);
}

export async function getDemoProductForCartAction(input: DemoProductCartInput) {
    return getDemoProductForCart(input);
}
