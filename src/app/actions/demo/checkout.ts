"use server";

import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { getOrCreateDemoGuestSession } from "@/lib/auth/guest-session-cookie";
import { DeliveryMinimumError } from "@/rules/delivery-minimum";
import { deliveryAddressSchema } from "@/schemas/address";
import {
    checkoutReviewRequestSchema,
    type CheckoutCartInput,
    type CheckoutFulfillment,
    type CheckoutReviewRequest,
} from "@/schemas/checkout";
import type { CustomerAddress } from "@/schemas/customer-address";
import {
    changeCustomerAddresses,
    getDemoCustomerAddress,
    getCustomerAddresses,
    savedAddressMissingMessage,
} from "@/services/customers/customer-address";
import { getDemoCheckoutCart, getDemoCheckoutReview } from "@/services/orders/checkout";
import { DeliveryPinError } from "@/services/delivery/geocoding";

export async function getDemoCheckoutCartAction(input: CheckoutCartInput) {
    const [cart, account] = await Promise.all([getDemoCheckoutCart(input), auth()]);
    const user = account?.user;
    const customer = user?.contextId === cart.contextId && user.role === "CUSTOMER" ? user : null;
    const addressBook = customer
        ? {
              userId: customer.id,
              addresses: await getCustomerAddresses("DEMO", {
                  contextId: cart.contextId,
                  userId: customer.id,
              }),
          }
        : null;

    return { cart, suggestedName: customer?.name?.trim() ?? "", addressBook };
}

export async function getDemoCheckoutReviewAction(input: CheckoutReviewRequest) {
    const { contextId, items, customer, fulfillment } = checkoutReviewRequestSchema.parse(input);
    let resolvedFulfillment: CheckoutFulfillment = { fulfillmentType: "PICKUP" };
    let saveForUserId: string | undefined;

    try {
        if (fulfillment.fulfillmentType === "DELIVERY") {
            const { destination } = fulfillment;
            if (destination.type === "saved") {
                const owner = { contextId, userId: destination.userId };
                const address = await getDemoCustomerAddress(owner, destination.addressId);
                if (!address) {
                    return {
                        ok: false as const,
                        error: savedAddressMissingMessage,
                        addresses: await getCustomerAddresses("DEMO", owner),
                    };
                }
                resolvedFulfillment = {
                    fulfillmentType: "DELIVERY",
                    address: deliveryAddressSchema.parse(address),
                };
            } else {
                resolvedFulfillment = { fulfillmentType: "DELIVERY", address: destination.address };
                saveForUserId = destination.saveForUserId;
            }
        }

        const review = await getDemoCheckoutReview({
            items,
            customer,
            fulfillment: resolvedFulfillment,
        });
        if (review.contextId !== contextId)
            return { ok: false as const, error: "A demonstração mudou. Reabra o checkout." };
        await getOrCreateDemoGuestSession(contextId);

        let savedAddresses: CustomerAddress[] | undefined;
        let addressSaveWarning: string | undefined;
        if (saveForUserId && resolvedFulfillment.fulfillmentType === "DELIVERY") {
            try {
                const result = await changeCustomerAddresses(
                    "DEMO",
                    { contextId, userId: saveForUserId },
                    { action: "create", address: resolvedFulfillment.address },
                    true,
                );
                if (result.ok) {
                    savedAddresses = result.addresses;
                    revalidatePath("/demo/conta");
                } else {
                    addressSaveWarning = result.message;
                }
            } catch {
                addressSaveWarning = "Não foi possível salvar este endereço na sua conta agora.";
            }
        }
        return { ok: true as const, ...review, savedAddresses, addressSaveWarning };
    } catch (error) {
        if (error instanceof DeliveryMinimumError || error instanceof DeliveryPinError)
            return { ok: false as const, error: error.message };
        throw error;
    }
}
