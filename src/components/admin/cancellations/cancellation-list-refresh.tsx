"use client";

import { useListRefresh } from "@/hooks/use-list-refresh";
import {
    cancellationListStateSchema,
    type CancellationListState,
} from "@/schemas/admin-cancellation";

type Props = { initialState: CancellationListState; endpoint: string };

function getSignature(state: CancellationListState | null): string {
    if (state === null) return "not-found";
    return JSON.stringify([
        state.contextId,
        state.requests.map((request) => [
            request.id,
            request.status,
            request.updatedAt,
            request.orderVersion,
            request.orderUpdatedAt,
            request.refund
                ? [request.refund.id, request.refund.status, request.refund.updatedAt]
                : null,
        ]),
    ]);
}

export function CancellationListRefresh({ initialState, endpoint }: Props) {
    const error = useListRefresh({
        initialState,
        endpoint,
        getSignature,
        parse: (value) => cancellationListStateSchema.parse(value),
        errorMessage: "Não foi possível consultar as solicitações.",
    });
    return (
        <p role="status" className="text-xs text-muted-foreground">
            {error
                ? "Não foi possível atualizar as solicitações agora. Os dados podem estar desatualizados."
                : "As solicitações são atualizadas periodicamente, a cada 15 segundos."}
        </p>
    );
}
