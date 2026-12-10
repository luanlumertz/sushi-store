import Link from "next/link";
import { OrdersListRefresh } from "@/components/orders/orders-list-refresh";
import { getOrderPaymentStatusLabel, orderStatusLabels } from "@/data/order-status-labels";
import { formatCurrency } from "@/utils/format-currency";
import type { CustomerOrderListItem } from "@/services/orders/customer-orders";

type Props = {
    contextId: string;
    userId?: string;
    orders: CustomerOrderListItem[];
};

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
});

export function DemoActiveOrders({ contextId, userId, orders }: Props) {
    const params = new URLSearchParams({ contextId });
    if (userId) params.set("userId", userId);

    return (
        <section aria-label="Pedidos ativos" className="my-6 space-y-4">
            <header className="space-y-2">
                <h2 className="text-xl font-semibold">Pedidos ativos</h2>
                <p className="text-sm text-muted-foreground">
                    Retome o acompanhamento dos pedidos em andamento. Horários de Brasília.
                </p>
                <OrdersListRefresh
                    key={`active:${contextId}:${userId ?? "guest"}`}
                    endpoint={`/api/demo/pedidos/ativos?${params.toString()}`}
                    initialState={{
                        contextId,
                        orders: orders.map((order) => ({
                            id: order.id,
                            status: order.status,
                            paymentStatus: order.paymentStatus,
                            version: order.version,
                            updatedAt: order.updatedAt.toISOString(),
                        })),
                    }}
                />
            </header>

            {orders.length === 0 ? (
                <p className="rounded-lg border p-4 text-sm text-muted-foreground">
                    Você ainda não tem pedidos ativos nesta demonstração.
                </p>
            ) : (
                <ul className="grid gap-4 sm:grid-cols-2">
                    {orders.map((order) => (
                        <li key={order.id} className="space-y-3 rounded-lg border p-4">
                            <h3 className="break-all font-semibold">Pedido {order.id}</h3>
                            <p className="wrap-break-word">{order.restaurantName}</p>
                            <p>Status: {orderStatusLabels[order.status]}</p>
                            <p>Pagamento: {getOrderPaymentStatusLabel(order)}</p>
                            <p>
                                Modalidade:{" "}
                                {order.fulfillmentType === "DELIVERY"
                                    ? "Entrega"
                                    : "Retirada no estabelecimento"}
                            </p>
                            <p>Total: {formatCurrency(order.totalInCents)}</p>
                            <time
                                dateTime={order.createdAt.toISOString()}
                                className="block text-sm text-muted-foreground"
                            >
                                {dateFormatter.format(order.createdAt)}
                            </time>
                            <Link
                                href={`/demo/pedidos/${order.id}`}
                                className="inline-block text-sm underline"
                            >
                                Acompanhar pedido
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
