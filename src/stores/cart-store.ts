import { CART_STORAGE_VERSION, cartStorage, getCartStorageKey } from "@/stores/cart-storage";
import { Cart } from "@/types/cart";
import { Product } from "@/types/product";
import type { StateCreator } from "zustand";
import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";

type States = {
    cart: Cart[];
    revision: string;
    pendingOrders: Record<string, string>;
};

type Actions = {
    upsertCartItem: (product: Product, quantityDelta: number) => void;
    removeCartItem: (productId: string) => void;
    clearCart: () => void;
    setCartItemNotes: (productId: string, notes: string) => void;
    rememberOrder: (orderId: string, revision: string) => void;
    settleOrders: (paidIds: string[], cancelledIds: string[]) => void;
};

export type CartStoreState = States & Actions;

const cartStateCreator: StateCreator<CartStoreState> = (set) => ({
    cart: [],
    revision: crypto.randomUUID(),
    pendingOrders: {},

    upsertCartItem: (product, quantityDelta) =>
        set((state) => {
            if (!Number.isSafeInteger(quantityDelta) || quantityDelta === 0) {
                return state;
            }

            let newCart = [...state.cart];

            let productIndex = newCart.findIndex((item) => item.product.id === product.id);

            if (productIndex < 0) {
                newCart.push({
                    product,
                    quantity: 0,
                    notes: "",
                });
                productIndex = newCart.findIndex((item) => item.product.id === product.id);
            }

            // Cria um novo item para não alterar o objeto do estado anterior.
            const nextQuantity = newCart[productIndex].quantity + quantityDelta;

            if (!Number.isSafeInteger(nextQuantity)) {
                return state;
            }

            newCart[productIndex] = {
                ...newCart[productIndex],
                product: quantityDelta > 0 ? product : newCart[productIndex].product,
                quantity: nextQuantity,
            };

            if (newCart[productIndex].quantity <= 0) {
                newCart = newCart.filter((item) => item.product.id !== product.id);
            }

            return { cart: newCart, revision: crypto.randomUUID() };
        }),

    removeCartItem: (productId) =>
        set((state) => {
            const cart = state.cart.filter((item) => item.product.id !== productId);
            return cart.length === state.cart.length
                ? state
                : { cart, revision: crypto.randomUUID() };
        }),

    clearCart: () =>
        set((state) =>
            state.cart.length > 0 ? { cart: [], revision: crypto.randomUUID() } : state,
        ),

    setCartItemNotes: (productId, notes) =>
        set((state) => {
            if (!state.cart.some((item) => item.product.id === productId && item.notes !== notes)) {
                return state;
            }
            return {
                cart: state.cart.map((item) =>
                    item.product.id === productId ? { ...item, notes } : item,
                ),
                revision: crypto.randomUUID(),
            };
        }),

    rememberOrder: (orderId, revision) =>
        set((state) => ({
            pendingOrders: { ...state.pendingOrders, [orderId]: revision },
        })),

    settleOrders: (paidIds, cancelledIds) =>
        set((state) => {
            const settledIds = new Set([...paidIds, ...cancelledIds]);
            if (!Object.keys(state.pendingOrders).some((id) => settledIds.has(id))) return state;

            // Um pedido antigo nunca deve apagar uma seleção feita depois da compra.
            const clearCart = paidIds.some((id) => state.pendingOrders[id] === state.revision);
            return {
                pendingOrders: Object.fromEntries(
                    Object.entries(state.pendingOrders).filter(([id]) => !settledIds.has(id)),
                ),
                ...(clearCart ? { cart: [], revision: crypto.randomUUID() } : {}),
            };
        }),
});

export function createCartStore(contextKey: string) {
    return createStore<CartStoreState>()(
        persist(cartStateCreator, {
            name: getCartStorageKey(contextKey),
            storage: cartStorage,
            version: CART_STORAGE_VERSION,
            partialize: (state) => ({
                cart: state.cart,
                revision: state.revision,
                pendingOrders: state.pendingOrders,
            }),
            skipHydration: true,
        }),
    );
}
