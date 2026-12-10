import { OrderDetailsContent } from "@/components/orders/order-details-content";

import Link from "next/link";
import { notFound } from "next/navigation";

import { getOrderPaymentStatusLabel, orderStatusLabels } from "@/data/order-status-labels";

import { getDemoOrderById } from "@/services/orders/order";

import { OrderTrackingRefresh } from "@/components/orders/order-tracking-refresh";
import { StartPaymentButton } from "@/components/demo/orders/start-payment-button";
import { canCancelUnpaidOrder, canRequestPaidOrderCancellation } from "@/rules/order-cancellation";
import { CancelUnpaidOrderButton } from "@/components/demo/orders/cancel-unpaid-order-button";
import { RequestOrderCancellationButton } from "@/components/demo/orders/request-order-cancellation-button";
import { CancellationRequestHistory } from "@/components/demo/orders/cancellation-request-history";

type Props = {
    params: Promise<{ orderId: string }>;
};

async function Page({ params }: Props) {
    const { orderId } = await params;
    const order = await getDemoOrderById(orderId);

    if (!order) {
        notFound();
    }

    const canStartPayment =
        order.status === "AWAITING_PAYMENT" &&
        ["PENDING", "FAILED", "EXPIRED"].includes(order.paymentStatus);

    const hasPendingCancellationRequest = order.cancellationRequests.some(
        (request) => request.status === "PENDING",
    );

    const canRequestCancellation = canRequestPaidOrderCancellation({
        ...order,
        hasPendingCancellationRequest,
    });

    return (
        <main className="w-full max-w-4xl mx-auto px-4 py-8 space-y-6">
            <header className="space-y-2">
                <Link href="/demo" className="text-sm underline">
                    Voltar para a Demo
                </Link>

                <h1 className="text-2xl font-semibold">Acompanhar pedido</h1>

                <p className="text-sm text-muted-foreground break-all">Pedido Demo: {order.id}</p>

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

            <section className="space-y-2">
                <h2 className="font-semibold">Dados do pedido</h2>

                <p className="wrap-break-word">Cliente: {order.customerName}</p>

                <p>Status: {orderStatusLabels[order.status]}</p>

                <p>Pagamento: {getOrderPaymentStatusLabel(order)}</p>

                <p>
                    Modalidade:{" "}
                    {order.fulfillmentType === "DELIVERY"
                        ? "Entrega"
                        : "Retirada no estabelecimento"}
                </p>
            </section>

            {canStartPayment && (
                <StartPaymentButton
                    key={order.id}
                    input={{
                        contextId: order.contextId,
                        orderId: order.id,
                    }}
                />
            )}

            {canCancelUnpaidOrder(order) && (
                <CancelUnpaidOrderButton
                    key={`${order.id}:${order.version}`}
                    input={{
                        contextId: order.contextId,
                        orderId: order.id,
                        expectedVersion: order.version,
                    }}
                />
            )}

            {canRequestCancellation && (
                <RequestOrderCancellationButton
                    key={`request:${order.id}:${order.version}`}
                    input={{
                        contextId: order.contextId,
                        orderId: order.id,
                        expectedVersion: order.version,
                    }}
                />
            )}

            {hasPendingCancellationRequest && (
                <p role="status" className="text-sm text-muted-foreground">
                    Solicitação de cancelamento enviada. Aguardando decisão do administrador.
                </p>
            )}

            <OrderDetailsContent order={order} />

            <CancellationRequestHistory requests={order.cancellationRequests} />
        </main>
    );
}

export default Page;
