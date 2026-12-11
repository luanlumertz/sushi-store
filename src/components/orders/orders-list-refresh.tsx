"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useListRefresh } from "@/hooks/use-list-refresh";
import { ordersListStateSchema, type OrdersListState } from "@/schemas/order";

type Props = { initialState: OrdersListState; endpoint: string; showReloadButton?: boolean };

function getSignature(state: OrdersListState | null): string {
    if (state === null) {
        return "not-found";
    }

    return JSON.stringify([
        state.contextId,
        state.orders.map((order) => [
            order.id,
            order.status,
            order.paymentStatus,
            order.version,
            order.updatedAt,
        ]),
    ]);
}

export function OrdersListRefresh({ initialState, endpoint, showReloadButton = false }: Props) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const error = useListRefresh({
        initialState,
        endpoint,
        getSignature,
        parse: (value) => ordersListStateSchema.parse(value),
        errorMessage: "Não foi possível consultar os pedidos.",
    });
    return (
        <div className="space-y-3">
            <p role="status" className="text-xs text-muted-foreground">
                {error
                    ? "Não foi possível atualizar a lista agora. Os dados podem estar desatualizados."
                    : "A lista de pedidos é atualizada periodicamente."}
            </p>
            {showReloadButton && (
                <Button
                    type="button"
                    className="w-full"
                    disabled={isPending}
                    onClick={() => startTransition(() => router.refresh())}
                >
                    {isPending ? "Atualizando pedidos..." : "Atualizar pedidos"}
                </Button>
            )}
        </div>
    );
}
