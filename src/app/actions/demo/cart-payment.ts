"use server";

import type { CartPaymentQuery } from "@/schemas/cart";
import { getDemoCartOrderPayments } from "@/services/orders/cart-payment";

export async function getDemoCartOrderPaymentsAction(input: CartPaymentQuery) {
    return getDemoCartOrderPayments(input);
}
