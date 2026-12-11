import Link from "next/link";
import { AdminPageHeading } from "@/components/admin/admin-page-heading";
import { CancellationFilters } from "@/components/admin/cancellations/cancellation-filters";
import { CancellationListRefresh } from "@/components/admin/cancellations/cancellation-list-refresh";
import { RefundStatusBadge } from "@/components/orders/refund-status-badge";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import {
    cancellationRequestStatusLabels,
    getOrderPaymentStatusLabel,
    orderStatusLabels,
} from "@/data/order-status-labels";
import type { AdminCancellationFilters } from "@/schemas/admin-cancellation";
import {
    buildCancellationListState,
    type AdminCancellationListItem,
} from "@/services/orders/cancellations/admin-cancellation";
import { formatCurrency } from "@/utils/format-currency";
import { formatDateTime } from "@/utils/format-date-time";
import { getCancellationFiltersQuery } from "@/utils/search-params/parse-cancellation-search-params";

type Props = {
    mode: "STORE" | "DEMO";
    contextId: string;
    requests: AdminCancellationListItem[];
    filters: AdminCancellationFilters;
};

const requestVariants = {
    PENDING: "warning",
    APPROVED: "success",
    REJECTED: "destructive",
} as const;

export function InvalidCancellationFilters({
    mode,
    message,
}: {
    mode: Props["mode"];
    message: string;
}) {
    const basePath = mode === "STORE" ? "/admin/cancelamentos" : "/demo/admin/cancelamentos";

    return (
        <main className="space-y-6 px-5 py-6 sm:p-8">
            <AdminPageHeading title="Cancelamentos" />
            <section className="section-card space-y-4">
                <p role="alert" className="text-sm text-destructive">
                    Não foi possível aplicar o filtro informado. {message}
                </p>
                <Button asChild variant="outline">
                    <Link href={basePath}>Limpar filtros</Link>
                </Button>
            </section>
        </main>
    );
}

export function CancellationList({ mode, contextId, requests, filters }: Props) {
    const isStore = mode === "STORE";
    const adminPath = isStore ? "/admin" : "/demo/admin";
    const apiPath = isStore ? "/api/admin/cancelamentos" : "/api/demo/admin/cancelamentos";
    const query = getCancellationFiltersQuery(filters);

    return (
        <main className="space-y-6 px-5 py-6 sm:p-8">
            <AdminPageHeading
                title="Cancelamentos"
                description={
                    isStore
                        ? "Acompanhe as solicitações e reembolsos da Loja. Horários de Brasília."
                        : "Analise as solicitações e acompanhe os reembolsos de teste desta sessão. Horários de Brasília."
                }
            />
            <CancellationFilters
                key={query}
                basePath={`${adminPath}/cancelamentos`}
                filters={filters}
            />

            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(215px,1fr)]">
                <section className="section-card min-w-0 space-y-4">
                    <h2 className="text-lg font-semibold">
                        {filters.status
                            ? cancellationRequestStatusLabels[filters.status]
                            : "Solicitações"}{" "}
                        · {requests.length}
                    </h2>
                    {requests.length === 0 ? (
                        <p className="rounded-lg bg-muted/55 p-4 text-sm text-muted-foreground">
                            {query
                                ? "Nenhuma solicitação corresponde ao filtro informado."
                                : "Nenhuma solicitação de cancelamento encontrada."}
                        </p>
                    ) : (
                        <div>
                            <div
                                aria-hidden="true"
                                className="mb-3 hidden grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-3 rounded-md bg-muted px-4 py-2 text-xs font-medium text-muted-foreground md:grid"
                            >
                                <span>Pedido / Cliente</span>
                                <span>Situação</span>
                                <span>Pagamento</span>
                                <span className="min-w-16 text-right">Valor</span>
                            </div>
                            <ul className="space-y-3">
                                {requests.map((request) => (
                                    <li key={request.id}>
                                        <CancellationRow
                                            request={request}
                                            adminPath={adminPath}
                                            isStore={isStore}
                                        />
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                    <CancellationListRefresh
                        key={`${contextId}:${query}`}
                        endpoint={`${apiPath}${query ? `?${query}` : ""}`}
                        initialState={buildCancellationListState(contextId, requests)}
                    />
                </section>

                <aside className="section-card space-y-3">
                    <h2 className="text-lg font-semibold">Acompanhe a devolução</h2>
                    <p className="text-sm text-muted-foreground">
                        A aprovação cancela o pedido. O status do reembolso indica quando a
                        devolução foi confirmada.
                    </p>
                    {!isStore && (
                        <p className="text-sm text-muted-foreground">
                            No modo manual, abra o pedido para decidir uma solicitação pendente.
                        </p>
                    )}
                </aside>
            </div>
        </main>
    );
}

function CancellationRow({
    request,
    adminPath,
    isStore,
}: {
    request: AdminCancellationListItem;
    adminPath: string;
    isStore: boolean;
}) {
    const refund = request.refunds[0];
    const requiresReview = !isStore && request.status === "PENDING";

    return (
        <article className="space-y-3 rounded-lg bg-muted/55 p-4 text-sm">
            <div className="grid items-start gap-3 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
                <div className="min-w-0 space-y-1">
                    <h3 className="wrap-break-word font-semibold">
                        <span title={request.orderId}>
                            #{request.orderId.slice(0, 8).toUpperCase()}
                        </span>
                        {" · "}
                        {request.order.customerName}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                        Solicitada em{" "}
                        <time dateTime={request.createdAt.toISOString()}>
                            {formatDateTime(request.createdAt)}
                        </time>
                    </p>
                    <p className="text-xs text-muted-foreground">
                        {orderStatusLabels[request.order.status]}
                    </p>
                </div>
                <StatusBadge
                    variant={requestVariants[request.status]}
                    className="max-w-full px-2 py-1.5 text-xs"
                >
                    {cancellationRequestStatusLabels[request.status]}
                </StatusBadge>
                <p className="text-muted-foreground">
                    <span className="md:sr-only">Pagamento: </span>
                    {getOrderPaymentStatusLabel(request.order)}
                </p>
                <p className="font-medium tabular-nums md:min-w-16 md:text-right">
                    <span className="md:sr-only">Valor: </span>
                    {formatCurrency(request.order.totalInCents)}
                </p>
            </div>
            {request.decidedAt && (
                <p className="text-xs text-muted-foreground">
                    Decidida em{" "}
                    <time dateTime={request.decidedAt.toISOString()}>
                        {formatDateTime(request.decidedAt)}
                    </time>
                </p>
            )}
            {refund && (
                <div className="space-y-2 border-t pt-3">
                    <RefundStatusBadge status={refund.status} />
                    <p className="text-muted-foreground">
                        Tentativa {refund.attemptNumber} · {formatCurrency(refund.amountInCents)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        Atualizada em{" "}
                        <time dateTime={refund.updatedAt.toISOString()}>
                            {formatDateTime(refund.updatedAt)}
                        </time>
                    </p>
                    {refund.processedAt && (
                        <p className="text-xs text-muted-foreground">
                            Resultado registrado em{" "}
                            <time dateTime={refund.processedAt.toISOString()}>
                                {formatDateTime(refund.processedAt)}
                            </time>
                        </p>
                    )}
                </div>
            )}
            <Button
                asChild
                variant={requiresReview ? "default" : "outline"}
                className="w-full sm:w-auto"
            >
                <Link href={`${adminPath}/pedidos/${request.orderId}#cancelamento`}>
                    {requiresReview ? "Analisar solicitação" : "Ver detalhes do pedido"}
                </Link>
            </Button>
        </article>
    );
}
