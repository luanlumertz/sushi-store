"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { ordersListStateSchema, type OrdersListState } from "@/schemas/order";

type Props = {
    initialState: OrdersListState;
    endpoint: string;
};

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

async function fetchOrdersState(url: string): Promise<OrdersListState | null> {
    const response = await fetch(url, {
        cache: "no-store",
        credentials: "same-origin",
    });

    if ([401, 403, 404].includes(response.status)) {
        return null;
    }

    if (!response.ok) {
        throw new Error("Não foi possível consultar os pedidos.");
    }

    return ordersListStateSchema.parse(await response.json());
}

export function OrdersListRefresh({ initialState, endpoint }: Props) {
    const router = useRouter();
    const lastRefresh = useRef<string | null>(null);
    const initialSignature = getSignature(initialState);

    const { data, error } = useSWR<OrdersListState | null, Error>(
        [endpoint, initialState.contextId],
        ([url]: [string, string]) => fetchOrdersState(url),
        {
            fallbackData: initialState,
            refreshInterval: (state) => (state === null ? 0 : 15_000),
            errorRetryCount: 3,
        },
    );

    useEffect(() => {
        if (data === undefined) {
            return;
        }

        const signature = getSignature(data);

        if (signature === initialSignature || signature === lastRefresh.current) {
            return;
        }

        lastRefresh.current = signature;
        router.refresh();
    }, [data, initialSignature, router]);

    return (
        <p role="status" className="text-xs text-muted-foreground">
            {error
                ? "Não foi possível atualizar a lista agora. Os dados podem estar desatualizados."
                : "A lista de pedidos é atualizada periodicamente."}
        </p>
    );
}
