import { notFound, redirect } from "next/navigation";
import { CancellationRequestForm } from "@/components/demo/orders/cancellation-request-form";
import { CancellationRequestResult } from "@/components/demo/orders/cancellation-request-result";
import { Footer } from "@/components/layout/footer";
import { OrderTrackingRefresh } from "@/components/orders/order-tracking-refresh";
import { orderStatusLabels } from "@/data/order-status-labels";
import { canRequestPaidOrderCancellation } from "@/rules/order-cancellation";
import { getDemoOrderById } from "@/services/orders/order";
import { formatCurrency } from "@/utils/format-currency";
import { formatDateTime } from "@/utils/format-date-time";

type Props = {
    params: Promise<{ orderId: string }>;
    searchParams: Promise<{ solicitacao?: string | string[] }>;
};

export default async function Page({ params, searchParams }: Props) {
    const [{ orderId }, { solicitacao }] = await Promise.all([params, searchParams]);
    const order = await getDemoOrderById(orderId);
    if (!order) notFound();

    const request = solicitacao
        ? order.cancellationRequests.find((entry) => entry.id === solicitacao)
        : order.cancellationRequests.find(
              (entry) => entry.status === "PENDING" || entry.status === "APPROVED",
          );

    if (solicitacao && !request) notFound();
    if (
        !request &&
        !canRequestPaidOrderCancellation({ ...order, hasPendingCancellationRequest: false })
    ) {
        redirect(`/demo/pedidos/${order.id}`);
    }

    const title =
        request?.status === "PENDING"
            ? "Recebemos sua solicitação"
            : request?.status === "APPROVED"
              ? "Pedido cancelado"
              : request?.status === "REJECTED"
                ? order.status === "PREPARING"
                    ? "O pedido segue em preparo"
                    : "O pedido segue normalmente"
                : "Solicitar cancelamento";

    const total = formatCurrency(order.totalInCents);
    return (
        <>
            <main className="site-container space-y-6 py-5 md:py-12">
                <header className="space-y-4">
                    <p className="page-kicker uppercase">Sushi Store / Cliente</p>
                    <h1 className="page-title">{title}</h1>
                    <p className="text-sm text-muted-foreground">
                        Pedido #{order.id.slice(0, 8).toUpperCase()} ·{" "}
                        {request
                            ? `${request.decidedAt ? "Decisão" : "Solicitado em"} ${formatDateTime(request.decidedAt ?? request.createdAt)}`
                            : `${orderStatusLabels[order.status]} · Total ${total}`}
                    </p>
                </header>
                {request ? (
                    <CancellationRequestResult order={order} request={request} />
                ) : (
                    <div className="grid items-start gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                        <CancellationRequestForm
                            input={{
                                orderId: order.id,
                                contextId: order.contextId,
                                expectedVersion: order.version,
                            }}
                            total={total}
                        />
                        <aside className="section-card space-y-4">
                            <h2 className="text-xl font-semibold">Antes de enviar</h2>
                            <p className="text-sm text-muted-foreground">
                                O pedido aguarda a decisão da equipe antes de avançar. Você poderá
                                consultar a decisão no acompanhamento.
                            </p>
                        </aside>
                    </div>
                )}
                <OrderTrackingRefresh
                    endpoint={`/api/demo/pedidos/${order.id}`}
                    initialState={{
                        id: order.id,
                        status: order.status,
                        paymentStatus: order.paymentStatus,
                        version: order.version,
                        updatedAt: order.updatedAt.toISOString(),
                    }}
                />
            </main>
            <Footer />
        </>
    );
}
