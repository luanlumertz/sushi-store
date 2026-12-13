import Link from "next/link";
import { AdminPageHeading } from "@/components/admin/admin-page-heading";
import { CancellationFilters } from "@/components/admin/cancellations/cancellation-filters";
import { CancellationListRefresh } from "@/components/admin/cancellations/cancellation-list-refresh";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { cancellationReasonLabels } from "@/data/cancellation-reason-labels";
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
import { cn } from "@/utils/cn";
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

const cancellationColumns =
    "md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(72px,0.75fr)]";

function getRequestHref(request: AdminCancellationListItem, adminPath: string) {
    return adminPath === "/demo/admin" && request.status === "PENDING"
        ? `${adminPath}/cancelamentos/${request.orderId}?solicitacao=${request.id}`
        : `${adminPath}/pedidos/${request.orderId}#cancelamento`;
}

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
    const firstPending = requests.find((request) => request.status === "PENDING");
    const listTitle = filters.status
        ? cancellationRequestStatusLabels[filters.status]
        : requests.every((request) => request.status === "PENDING")
          ? "Aguardando análise"
          : "Solicitações";

    return (
        <main className="space-y-6 px-5 py-6 sm:p-8">
            <AdminPageHeading
                title="Cancelamentos"
                description="Analise solicitações antes de encerrar o pedido."
            />

            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(215px,1fr)]">
                <section className="section-card min-w-0 space-y-4">
                    <h2 className="text-lg font-semibold">
                        {listTitle} · {requests.length}
                    </h2>
                    {requests.length === 0 ? (
                        <p className="rounded-lg bg-muted/55 p-4 text-sm text-muted-foreground">
                            {query
                                ? "Nenhuma solicitação corresponde ao filtro informado."
                                : "Nenhuma solicitação de cancelamento encontrada."}
                        </p>
                    ) : (
                        <div className="space-y-3">
                            <div
                                aria-hidden="true"
                                className={cn(
                                    "hidden gap-3 rounded-md bg-muted px-3 py-2.5 text-xs font-medium text-muted-foreground md:grid",
                                    cancellationColumns,
                                )}
                            >
                                <span>Pedido / Cliente</span>
                                <span>Motivo</span>
                                <span>Pagamento</span>
                                <span>Valor</span>
                            </div>
                            <ul className="space-y-3">
                                {requests.map((request) => (
                                    <li key={request.id}>
                                        <CancellationRow request={request} adminPath={adminPath} />
                                    </li>
                                ))}
                            </ul>
                            {firstPending && !isStore && (
                                <Button asChild className="w-full">
                                    <Link href={getRequestHref(firstPending, adminPath)}>
                                        Analisar #{firstPending.orderId.slice(0, 8).toUpperCase()}
                                    </Link>
                                </Button>
                            )}
                        </div>
                    )}
                    <CancellationListRefresh
                        key={`${contextId}:${query}`}
                        endpoint={`${apiPath}${query ? `?${query}` : ""}`}
                        initialState={buildCancellationListState(contextId, requests)}
                    />
                    <details key={query} open={Boolean(query)} className="border-t pt-2">
                        <summary className="cursor-pointer text-sm text-muted-foreground">
                            Filtros
                        </summary>
                        <div className="mt-3">
                            <CancellationFilters
                                basePath={`${adminPath}/cancelamentos`}
                                filters={filters}
                            />
                        </div>
                    </details>
                </section>

                <aside className="section-card space-y-3">
                    <h2 className="text-lg font-semibold">Boas práticas</h2>
                    <p className="text-sm text-muted-foreground">
                        Confira o andamento do pedido antes de decidir. A aprovação cancela o pedido
                        e inicia o reembolso quando há pagamento confirmado.
                    </p>
                </aside>
            </div>
        </main>
    );
}

function CancellationRow({
    request,
    adminPath,
}: {
    request: AdminCancellationListItem;
    adminPath: string;
}) {
    return (
        <Link
            href={getRequestHref(request, adminPath)}
            className="block rounded-lg bg-muted/55 p-3 text-sm transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
        >
            <div className={cn("grid items-start gap-2 md:gap-3", cancellationColumns)}>
                <div className="min-w-0 space-y-1">
                    <h3 className="wrap-break-word font-semibold">
                        <span title={request.orderId}>
                            #{request.orderId.slice(0, 8).toUpperCase()}
                        </span>
                        {" · "}
                        {request.order.customerName}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                        <time dateTime={request.createdAt.toISOString()}>
                            {formatDateTime(request.createdAt)}
                        </time>
                        {" · "}
                        {orderStatusLabels[request.order.status]}
                    </p>
                </div>
                <p className="text-muted-foreground wrap-break-word">
                    <span className="md:sr-only">Motivo: </span>
                    {request.reason ? cancellationReasonLabels[request.reason] : "Não informado"}
                </p>
                <p className="text-muted-foreground">
                    <span className="md:sr-only">Pagamento: </span>
                    Cartão · {getOrderPaymentStatusLabel(request.order)}
                </p>
                <p className="tabular-nums text-muted-foreground">
                    <span className="md:sr-only">Valor: </span>
                    {formatCurrency(request.order.totalInCents)}
                </p>
            </div>
            {request.status !== "PENDING" && (
                <StatusBadge
                    variant={requestVariants[request.status]}
                    className="mt-2 px-2 py-1.5 text-xs"
                >
                    {cancellationRequestStatusLabels[request.status]}
                </StatusBadge>
            )}
        </Link>
    );
}
