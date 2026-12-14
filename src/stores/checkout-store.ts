import type { DeliveryAddress } from "@/schemas/address";
import type { CheckoutCustomer, CheckoutFulfillmentType } from "@/schemas/checkout";
import type { StateCreator } from "zustand";
import { createStore } from "zustand/vanilla";

type States = {
    name: CheckoutCustomer["name"];
    fulfillmentType: CheckoutFulfillmentType | null;
    address: { value: DeliveryAddress; userId: string | null } | null;
};

type Actions = {
    setName: (name: States["name"]) => void;
    setFulfillmentType: (fulfillmentType: CheckoutFulfillmentType) => void;
    setAddress: (address: DeliveryAddress, userId: string | null) => void;
};

export type CheckoutStoreState = States & Actions;

const checkoutStateCreator: StateCreator<CheckoutStoreState> = (set) => ({
    name: "",
    fulfillmentType: null,
    address: null,

    setName: (name) => set({ name }),
    setFulfillmentType: (fulfillmentType) => set({ fulfillmentType }),
    setAddress: (value, userId) => set({ address: { value, userId } }),
});

export function createCheckoutStore() {
    return createStore<CheckoutStoreState>()(checkoutStateCreator);
}
