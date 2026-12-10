import "server-only";

import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe/client";

export async function expireDemoCheckoutIfOpen(
    checkout: Stripe.Checkout.Session,
): Promise<Stripe.Checkout.Session> {
    if (checkout.status !== "open") {
        return checkout;
    }

    const stripe = getStripe();

    try {
        return await stripe.checkout.sessions.expire(checkout.id);
    } catch (error) {
        const currentCheckout = await stripe.checkout.sessions.retrieve(checkout.id);

        if (currentCheckout.status !== "expired" && currentCheckout.status !== "complete") {
            throw error;
        }

        return currentCheckout;
    }
}
