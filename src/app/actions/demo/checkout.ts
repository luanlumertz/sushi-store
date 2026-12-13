"use server";

import { auth } from "@/auth";
import { getOrCreateDemoGuestSession } from "@/lib/auth/guest-session-cookie";
import { DeliveryMinimumError } from "@/rules/delivery-minimum";
import type { CheckoutCartInput, CheckoutReviewInput } from "@/schemas/checkout";
import { getDemoCheckoutCart, getDemoCheckoutReview } from "@/services/orders/checkout";

export async function getDemoCheckoutCartAction(input: CheckoutCartInput) {
    const [cart, account] = await Promise.all([getDemoCheckoutCart(input), auth()]);
    const user = account?.user;
    const suggestedName =
        user?.contextId === cart.contextId && user.role === "CUSTOMER" ? user.name?.trim() : "";

    return { cart, suggestedName: suggestedName ?? "" };
}

export async function getDemoCheckoutReviewAction(input: CheckoutReviewInput) {
    try {
        const review = await getDemoCheckoutReview(input);
        await getOrCreateDemoGuestSession(review.contextId);
        return review;
    } catch (error) {
        if (error instanceof DeliveryMinimumError) return { error: error.message };
        throw error;
    }
}
