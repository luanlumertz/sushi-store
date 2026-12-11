import { OrdersListRefresh } from "@/components/orders/orders-list-refresh";
import { DemoOrderCard } from "@/components/demo/orders/order-card";
import type { CustomerOrderListItem } from "@/services/orders/customer-orders";

type Props = {
    contextId: string;
    userId?: string;
    orders: CustomerOrderListItem[];
};

export function DemoActiveOrders({ contextId, userId, orders }: Props) {
    const params = new URLSearchParams({ contextId });
    if (userId) params.set("userId", userId);

    return (
        <section id="pedidos-ativos" aria-labelledby="pedidos-ativos-titulo" className="space-y-4">
            <header className="space-y-2">
                <h2 id="pedidos-ativos-titulo" className="text-xl font-semibold">
                    Pedidos ativos
                </h2>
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
                <p className="section-card text-muted-foreground">
                    Você ainda não tem pedidos ativos nesta demonstração.
                </p>
            ) : (
                <ul className="grid gap-5 sm:grid-cols-2">
                    {orders.map((order) => (
                        <DemoOrderCard key={order.id} order={order} />
                    ))}
                </ul>
            )}
        </section>
    );
}
