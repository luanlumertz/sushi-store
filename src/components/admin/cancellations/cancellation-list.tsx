import Link from "next/link";
import {
    cancellationRequestStatusLabels,
    getOrderPaymentStatusLabel,
    orderStatusLabels,
    refundStatusLabels,
} from "@/data/order-status-labels";
import { formatCurrency } from "@/utils/format-currency";
import { getCancellationFiltersQuery } from "@/utils/search-params/parse-cancellation-search-params";
import type { AdminCancellationFilters } from "@/schemas/admin-cancellation";
import {
    buildCancellationListState,
    type AdminCancellationListItem,
} from "@/services/orders/cancellations/admin-cancellation";
import { CancellationFilters } from "@/components/admin/cancellations/cancellation-filters";
import { CancellationListRefresh } from "@/components/admin/cancellations/cancellation-list-refresh";

type Props = {
    mode: "STORE" | "DEMO";
    contextId: string;
    requests: AdminCancellationListItem[];
    filters: AdminCancellationFilters;
};

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
});

export function InvalidCancellationFilters({
    mode,
    message,
}: {
    mode: Props["mode"];
    message: string;
}) {
    return (
        <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8">
            <h1 className="text-2xl font-semibold">
                Cancelamentos da {mode === "STORE" ? "Loja" : "Demo"}
            </h1>
            <p role="alert">Não foi possível aplicar o filtro informado. {message}</p>
            <Link
                href={mode === "STORE" ? "/admin/cancelamentos" : "/demo/admin/cancelamentos"}
                className="text-sm underline"
            >
                Limpar filtros
            </Link>
        </main>
    );
}

export function CancellationList({ mode, contextId, requests, filters }: Props) {
    const isStore = mode === "STORE";
    const adminPath = isStore ? "/admin" : "/demo/admin";
    const apiPath = isStore ? "/api/admin/cancelamentos" : "/api/demo/admin/cancelamentos";
    const query = getCancellationFiltersQuery(filters);
    return (
        <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8">
            <header className="space-y-2">
                <h1 className="text-2xl font-semibold">
                    Cancelamentos da {isStore ? "Loja" : "Demo"}
                </h1>
                <p className="text-sm text-muted-foreground">
                    Solicitações {isStore ? "da Loja" : "exclusivas desta demonstração"}. Horários
                    de Brasília. A aprovação do cancelamento não confirma a conclusão do reembolso.
                </p>
                <CancellationListRefresh
                    key={`${contextId}:${query}`}
                    endpoint={`${apiPath}${query ? `?${query}` : ""}`}
                    initialState={buildCancellationListState(contextId, requests)}
                />
                <Link href={adminPath} className="inline-block text-sm underline">
                    Voltar para a administração
                </Link>
            </header>

            <CancellationFilters
                key={query}
                basePath={`${adminPath}/cancelamentos`}
                filters={filters}
            />

            {requests.length === 0 ? (
                <p className="rounded-lg border p-4 text-sm text-muted-foreground">
                    {query
                        ? "Nenhuma solicitação corresponde ao filtro informado."
                        : "Nenhuma solicitação de cancelamento encontrada."}
                </p>
            ) : (
                <ul className="space-y-4">
                    {requests.map((request) => {
                        const refund = request.refunds[0];
                        return (
                            <li key={request.id} className="space-y-3 rounded-lg border p-4">
                                <h2 className="break-all font-semibold">
                                    Solicitação {request.id}
                                </h2>
                                <p className="break-all">Pedido: {request.orderId}</p>
                                <p className="wrap-break-word">
                                    Cliente: {request.order.customerName}
                                </p>
                                <p>Situação: {cancellationRequestStatusLabels[request.status]}</p>
                                <p>Status do pedido: {orderStatusLabels[request.order.status]}</p>
                                <p>
                                    Pagamento do pedido: {getOrderPaymentStatusLabel(request.order)}
                                </p>
                                <p>Total do pedido: {formatCurrency(request.order.totalInCents)}</p>
                                <p className="text-sm text-muted-foreground">
                                    Solicitada em{" "}
                                    <time dateTime={request.createdAt.toISOString()}>
                                        {dateFormatter.format(request.createdAt)}
                                    </time>
                                </p>
                                {request.decidedAt && (
                                    <p className="text-sm text-muted-foreground">
                                        Decidida em{" "}
                                        <time dateTime={request.decidedAt.toISOString()}>
                                            {dateFormatter.format(request.decidedAt)}
                                        </time>
                                    </p>
                                )}
                                <div className="space-y-1 border-l pl-3">
                                    <h3 className="font-medium">Reembolso desta solicitação</h3>
                                    {refund ? (
                                        <>
                                            <p>
                                                Última tentativa: {refund.attemptNumber} —{" "}
                                                {refundStatusLabels[refund.status]}
                                            </p>
                                            <p>{formatCurrency(refund.amountInCents)}</p>
                                            <p className="text-sm text-muted-foreground">
                                                Atualizada em{" "}
                                                <time dateTime={refund.updatedAt.toISOString()}>
                                                    {dateFormatter.format(refund.updatedAt)}
                                                </time>
                                            </p>
                                            {refund.processedAt && (
                                                <p className="text-sm text-muted-foreground">
                                                    Resultado registrado em{" "}
                                                    <time
                                                        dateTime={refund.processedAt.toISOString()}
                                                    >
                                                        {dateFormatter.format(refund.processedAt)}
                                                    </time>
                                                </p>
                                            )}
                                        </>
                                    ) : (
                                        <p className="text-sm text-muted-foreground">
                                            Nenhum reembolso registrado para esta solicitação.
                                        </p>
                                    )}
                                </div>
                                <Link
                                    href={`${adminPath}/pedidos/${request.orderId}`}
                                    className="inline-block text-sm underline"
                                >
                                    Ver detalhes do pedido
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </main>
    );
}
