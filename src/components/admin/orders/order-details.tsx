import { OrderDetailsContent } from "@/components/orders/order-details-content";

import type { ReactNode } from "react";
import Link from "next/link";

import { getOrderPaymentStatusLabel, orderStatusLabels } from "@/data/order-status-labels";

import { OrderTrackingRefresh } from "@/components/orders/order-tracking-refresh";
import { CancellationRequestHistory } from "@/components/orders/cancellation-request-history";
import type { OrderDetails } from "@/services/orders/order-select";

type Props = {
    mode: "STORE" | "DEMO";
    order: OrderDetails;
    actions?: ReactNode;
    cancellationHistory?: ReactNode;
};

export function AdminOrderDetails({ mode, order, actions, cancellationHistory }: Props) {
    const isStore = mode === "STORE";
    const basePath = isStore ? "/admin/pedidos" : "/demo/admin/pedidos";
    const apiPath = isStore ? "/api/admin/pedidos" : "/api/demo/admin/pedidos";

    return (
        <main className="w-full max-w-4xl mx-auto px-4 py-8 space-y-6">
            <header className="space-y-2">
                <Link href={basePath} className="text-sm underline">
                    Voltar para os pedidos
                </Link>

                <h1 className="text-2xl font-semibold">
                    Detalhes do pedido {isStore ? "da Loja" : "Demo"}
                </h1>

                <p className="text-sm text-muted-foreground break-all">
                    Pedido {isStore ? "da Loja" : "Demo"}: {order.id}
                </p>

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

            {actions}

            <OrderDetailsContent order={order} />

            {cancellationHistory ?? (
                <CancellationRequestHistory requests={order.cancellationRequests} />
            )}
        </main>
    );
}
