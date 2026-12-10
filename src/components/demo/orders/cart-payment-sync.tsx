"use client";

import { useEffect } from "react";
import { useStore } from "zustand";
import { getDemoCartOrderPaymentsAction } from "@/app/actions/demo/cart-payment";
import { useContextStoreRegistry } from "@/components/providers/context-store-registry-provider";

export function DemoCartPaymentSync({ contextId }: { contextId: string }) {
    const registry = useContextStoreRegistry();
    const { cartStore } = registry.getOrCreate(`DEMO:${contextId}`);
    const pendingOrders = useStore(cartStore, (state) => state.pendingOrders);

    useEffect(() => {
        if (!cartStore.persist.hasHydrated()) void cartStore.persist.rehydrate();
    }, [cartStore]);

    useEffect(() => {
        const orderIds = Object.keys(pendingOrders);
        if (orderIds.length === 0) return;
        let active = true;
        let running = false;

        async function synchronize() {
            if (!active || running || document.visibilityState !== "visible") return;
            running = true;
            try {
                for (let offset = 0; active && offset < orderIds.length; offset += 50) {
                    const orders = await getDemoCartOrderPaymentsAction({
                        contextId,
                        orderIds: orderIds.slice(offset, offset + 50),
                    });
                    if (!active || !orders) return;
                    cartStore.getState().settleOrders(
                        orders
                            .filter((order) =>
                                ["PAID", "REFUND_PENDING", "REFUNDED"].includes(
                                    order.paymentStatus,
                                ),
                            )
                            .map((order) => order.id),
                        orders
                            .filter((order) => order.status === "CANCELLED")
                            .map((order) => order.id),
                    );
                }
            } catch {
                // Mantém o carrinho e tenta novamente quando a conexão voltar.
            } finally {
                running = false;
            }
        }

        void synchronize();
        const interval = window.setInterval(() => void synchronize(), 15_000);
        const onResume = () => void synchronize();
        window.addEventListener("focus", onResume);
        window.addEventListener("online", onResume);
        document.addEventListener("visibilitychange", onResume);
        return () => {
            active = false;
            window.clearInterval(interval);
            window.removeEventListener("focus", onResume);
            window.removeEventListener("online", onResume);
            document.removeEventListener("visibilitychange", onResume);
        };
    }, [cartStore, contextId, pendingOrders]);

    return null;
}
