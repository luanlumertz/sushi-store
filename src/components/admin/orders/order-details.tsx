import type { ReactNode } from "react";
import { AdminPageHeading } from "@/components/admin/admin-page-heading";
import { BackLink } from "@/components/layout/back-navigation";
import {
    OrderAddresses,
    OrderStatusHistory,
    OrderSummary,
} from "@/components/orders/order-details-content";
import { OrderPaymentBadge, OrderStatusBadge } from "@/components/orders/order-status-badge";
import { OrderTrackingRefresh } from "@/components/orders/order-tracking-refresh";
import { CancellationRequestHistory } from "@/components/orders/cancellation-request-history";
import { StatusBadge } from "@/components/ui/status-badge";
import type { OrderDetails } from "@/services/orders/order-select";
import { formatCurrency } from "@/utils/format-currency";
import { formatDateTime } from "@/utils/format-date-time";

type Props = {
    mode: "STORE" | "DEMO";
    order: OrderDetails;
    advanceAction?: ReactNode;
    pendingCancellation?: ReactNode;
    cancellationHistory?: ReactNode;
};

export function AdminOrderDetails({
    mode,
    order,
    advanceAction,
    pendingCancellation,
    cancellationHistory,
}: Props) {
    const isStore = mode === "STORE";
    const basePath = isStore ? "/admin/pedidos" : "/demo/admin/pedidos";
    const apiPath = isStore ? "/api/admin/pedidos" : "/api/demo/admin/pedidos";

    return (
        <main className="space-y-6 px-5 py-6 sm:p-8">
            <AdminPageHeading
                title={`Pedido #${order.id.slice(0, 8).toUpperCase()}`}
                description={
                    <>
                        <time dateTime={order.createdAt.toISOString()}>
                            {formatDateTime(order.createdAt)}
                        </time>
                        {" · "}
                        {order.fulfillmentType === "DELIVERY" ? "Entrega" : "Retirada"}
                    </>
                }
            >
                <BackLink href={basePath}>Voltar aos pedidos</BackLink>
            </AdminPageHeading>

            <OrderTrackingRefresh
                key={order.id}
                endpoint={`${apiPath}/${order.id}`}
                initialState={{
                    id: order.id,
                    status: order.status,
                    paymentStatus: order.paymentStatus,
                    version: order.version,
                    updatedAt: order.updatedAt.toISOString(),
                }}
            />

            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(230px,1fr)]">
                <div className="min-w-0 space-y-5">
                    <section className="section-card space-y-4">
                        <h2 className="text-lg font-semibold">Itens do pedido</h2>
                        <OrderSummary order={order} />
                    </section>
                    <section className="section-card space-y-4">
                        <h2 className="text-lg font-semibold">Cliente e endereço</h2>
                        <p className="wrap-break-word text-sm font-medium">{order.customerName}</p>
                        <OrderAddresses order={order} className="text-sm" />
                    </section>
                    <OrderStatusHistory order={order} className="section-card" />
                </div>
                <aside className="min-w-0 space-y-5">
                    <section className="section-card space-y-4">
                        <OrderStatusBadge status={order.status} />
                        <h2 className="text-lg font-semibold">Controle de status</h2>
                        {advanceAction ?? (
                            <p className="text-sm text-muted-foreground">
                                {pendingCancellation
                                    ? "Resolva a solicitação de cancelamento antes de avançar o pedido."
                                    : "Nenhuma ação de avanço manual disponível."}
                            </p>
                        )}
                    </section>
                    <section className="section-card space-y-4">
                        <OrderPaymentBadge order={order} />
                        <h2 className="text-lg font-semibold">Pagamento</h2>
                        <p className="text-sm text-muted-foreground">
                            Total do pedido · {formatCurrency(order.totalInCents)}
                        </p>
                    </section>
                    {order.cancellationRequests.length > 0 && (
                        <div id="cancelamento" className="scroll-mt-52 space-y-5">
                            {pendingCancellation && (
                                <section className="section-card space-y-4">
                                    <StatusBadge variant="warning">Aguardando análise</StatusBadge>
                                    <h2 className="text-lg font-semibold">
                                        Cancelamento solicitado
                                    </h2>
                                    {pendingCancellation}
                                </section>
                            )}
                            {cancellationHistory ?? (
                                <CancellationRequestHistory
                                    requests={order.cancellationRequests}
                                    className="section-card"
                                    showRefundBadges
                                />
                            )}
                        </div>
                    )}
                </aside>
            </div>
            <p className="wrap-break-word text-xs text-muted-foreground">
                ID do pedido · {order.id}
            </p>
        </main>
    );
}
