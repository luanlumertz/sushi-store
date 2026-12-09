"use client";

import { useListRefresh } from "@/hooks/use-list-refresh";
import { ordersListStateSchema, type OrdersListState } from "@/schemas/order";

type Props = { initialState: OrdersListState; endpoint: string };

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

export function OrdersListRefresh({ initialState, endpoint }: Props) {
    const error = useListRefresh({
        initialState,
        endpoint,
        getSignature,
        parse: (value) => ordersListStateSchema.parse(value),
        errorMessage: "N?o foi poss?vel consultar os pedidos.",
    });
    return (
        <p role="status" className="text-xs text-muted-foreground">
            {error
                ? "N?o foi poss?vel atualizar a lista agora. Os dados podem estar desatualizados."
                : "A lista de pedidos ? atualizada periodicamente."}
        </p>
    );
}
