import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer } from "@/components/layout/footer";
import { OrderAddresses, OrderSummary } from "@/components/orders/order-details-content";
import { OrderProgress } from "@/components/demo/orders/order-progress";
import { OrderPaymentBadge, OrderStatusBadge } from "@/components/orders/order-status-badge";
import { OrderTrackingRefresh } from "@/components/orders/order-tracking-refresh";
import { StartPaymentButton } from "@/components/demo/orders/start-payment-button";
import { CancelUnpaidOrderButton } from "@/components/demo/orders/cancel-unpaid-order-button";
import { RequestOrderCancellationButton } from "@/components/demo/orders/request-order-cancellation-button";
import { CancellationRequestHistory } from "@/components/demo/orders/cancellation-request-history";
import { getDemoOrderById } from "@/services/orders/order";
import { canCancelUnpaidOrder, canRequestPaidOrderCancellation } from "@/rules/order-cancellation";
import { formatCurrency } from "@/utils/format-currency";
import { formatDateTime } from "@/utils/format-date-time";
import type { OrderStatus } from "@/generated/prisma/client";

type Props = { params: Promise<{ orderId: string }> };

const headings: Record<OrderStatus, string> = {
    AWAITING_PAYMENT: "Só falta confirmar o pagamento",
    RECEIVED: "Seu pedido foi recebido",
    PREPARING: "Seu sushi está sendo preparado",
    OUT_FOR_DELIVERY: "Seu pedido está a caminho",
    DELIVERED: "Seu pedido foi entregue",
    READY_FOR_PICKUP: "Pronto para retirar!",
    PICKED_UP: "Seu pedido foi retirado",
    CANCELLED: "Pedido cancelado",
};

export default async function Page({ params }: Props) {
    const { orderId } = await params;
    const order = await getDemoOrderById(orderId);
    if (!order) notFound();

    const canPayOrCancel = canCancelUnpaidOrder(order);
    const isPickup = order.fulfillmentType === "PICKUP";
    const hasPendingCancellationRequest = order.cancellationRequests.some(
        (request) => request.status === "PENDING",
    );
    const canRequestCancellation = canRequestPaidOrderCancellation({
        ...order,
        hasPendingCancellationRequest,
    });
    const paymentNeedsRetry =
        order.status === "AWAITING_PAYMENT" && ["FAILED", "EXPIRED"].includes(order.paymentStatus);
    const title = paymentNeedsRetry
        ? "O pagamento não foi concluído"
        : hasPendingCancellationRequest && order.status !== "CANCELLED"
          ? "Recebemos sua solicitação"
          : headings[order.status];
    const latestRequest = order.cancellationRequests[0];
    const confirmedRefund = order.cancellationRequests
        .flatMap((request) => request.refunds)
        .find((refund) => refund.status === "SUCCEEDED");
    const cancellationInput = {
        contextId: order.contextId,
        orderId: order.id,
        expectedVersion: order.version,
    };

    return (
        <>
            <main className="site-container space-y-6 py-5 md:py-12">
                <header className="space-y-2">
                    <Link
                        href="/demo"
                        className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
                    >
                        Voltar ao cardápio
                    </Link>
                    <h1 className="page-title">{title}</h1>
                    <p className="text-muted-foreground">
                        {isPickup ? "Retirada no estabelecimento" : "Entrega"} ·{" "}
                        <time dateTime={order.createdAt.toISOString()}>
                            {formatDateTime(order.createdAt)}
                        </time>
                    </p>
                    <p className="text-xs text-muted-foreground wrap-break-word">
                        Pedido Demo: {order.id}
                    </p>
                    <OrderTrackingRefresh
                        key={order.id}
                        endpoint={`/api/demo/pedidos/${order.id}`}
                        initialState={{
                            id: order.id,
                            status: order.status,
                            paymentStatus: order.paymentStatus,
                            version: order.version,
                            updatedAt: order.updatedAt.toISOString(),
                        }}
                    />
                </header>

                <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
                    <div className="min-w-0 space-y-5">
                        <div className="section-card space-y-5">
                            {paymentNeedsRetry ? (
                                <OrderPaymentBadge order={order} />
                            ) : (
                                <OrderStatusBadge status={order.status} />
                            )}
                            {canPayOrCancel && (
                                <section className="space-y-4">
                                    <h2 className="text-xl font-semibold">
                                        Pagamento com cartão de teste
                                    </h2>
                                    <p className="page-title tabular-nums">
                                        {formatCurrency(order.totalInCents)}
                                    </p>
                                    <StartPaymentButton
                                        key={order.id}
                                        input={{ contextId: order.contextId, orderId: order.id }}
                                    />
                                    <CancelUnpaidOrderButton
                                        key={`${order.id}:${order.version}`}
                                        input={cancellationInput}
                                    />
                                </section>
                            )}
                            {order.status === "CANCELLED" && order.paymentStatus === "REFUNDED" && (
                                <section className="space-y-2">
                                    <h2 className="text-xl font-semibold">
                                        Seu reembolso foi concluído
                                    </h2>
                                    {confirmedRefund && (
                                        <p className="page-title tabular-nums">
                                            {formatCurrency(confirmedRefund.amountInCents)}
                                        </p>
                                    )}
                                    <p className="text-muted-foreground">
                                        O reembolso foi registrado pelo Stripe no cartão de teste.
                                    </p>
                                </section>
                            )}
                            {order.paymentStatus === "REFUND_PENDING" && (
                                <p
                                    role="status"
                                    className="rounded-lg bg-warning p-4 text-warning-foreground"
                                >
                                    O reembolso de teste aguarda confirmação do Stripe.
                                </p>
                            )}
                            {hasPendingCancellationRequest && (
                                <p
                                    role="status"
                                    className="rounded-lg bg-warning p-4 text-warning-foreground"
                                >
                                    Cancelamento em análise. A decisão aparecerá neste
                                    acompanhamento.
                                </p>
                            )}
                            {latestRequest?.status === "REJECTED" &&
                                order.status !== "CANCELLED" && (
                                    <p className="rounded-lg bg-destructive-surface p-4 text-destructive">
                                        A solicitação de cancelamento foi recusada.
                                    </p>
                                )}
                            <OrderProgress order={order} />
                            {canRequestCancellation && (
                                <RequestOrderCancellationButton
                                    key={`request:${order.id}:${order.version}`}
                                    input={cancellationInput}
                                />
                            )}
                        </div>
                        {order.cancellationRequests.length > 0 && (
                            <div className="section-card [&_h2]:text-xl">
                                <CancellationRequestHistory requests={order.cancellationRequests} />
                            </div>
                        )}
                    </div>

                    <div className="min-w-0 space-y-5">
                        <section className="section-card space-y-4">
                            <OrderPaymentBadge order={order} />
                            <h2 className="text-xl font-semibold">Resumo do pedido</h2>
                            <OrderSummary order={order} />
                        </section>
                        <OrderAddresses
                            order={order}
                            title={isPickup ? "Retire aqui" : "Onde vamos entregar"}
                            className="section-card [&>h2]:text-xl"
                        />
                        <p className="text-xs text-muted-foreground wrap-break-word">
                            Pedido de {order.customerName} · Horários de Brasília.
                        </p>
                    </div>
                </div>
            </main>
            <Footer />
        </>
    );
}
