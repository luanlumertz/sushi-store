import Link from "next/link";
import { OrdersListRefresh } from "@/components/orders/orders-list-refresh";
import { DemoOrderCard } from "@/components/demo/orders/order-card";
import { Button } from "@/components/ui/button";
import type { CustomerOrderListItem } from "@/services/orders/customer-orders";

type Props = {
    contextId: string;
    userId?: string;
    orders: CustomerOrderListItem[];
    limit?: number;
    showRefresh?: boolean;
};

export function DemoActiveOrders({ contextId, userId, orders, limit, showRefresh = true }: Props) {
    const params = new URLSearchParams({ contextId });
    if (userId) params.set("userId", userId);
    const visibleOrders = orders.slice(0, limit ?? orders.length);
    const remaining = orders.length - visibleOrders.length;

    return (
        <section
            hidden={orders.length === 0}
            id="pedidos-ativos"
            aria-labelledby="pedidos-ativos-titulo"
            className="scroll-mt-40 space-y-4"
        >
            <header className="space-y-2">
                <h2 id="pedidos-ativos-titulo" className="text-xl font-semibold">
                    Pedidos ativos
                </h2>
                <p className="text-sm text-muted-foreground">
                    Retome o acompanhamento dos pedidos em andamento. Horários de Brasília.
                </p>
                {showRefresh && (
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
                )}
            </header>

            {orders.length > 0 && (
                <ul className="grid gap-5 sm:grid-cols-2">
                    {visibleOrders.map((order) => (
                        <DemoOrderCard key={order.id} order={order} />
                    ))}
                </ul>
            )}
            {remaining > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-muted-foreground">
                        +{remaining}{" "}
                        {remaining === 1 ? "pedido em andamento" : "pedidos em andamento"}
                    </p>
                    <Button asChild variant="outline">
                        <Link href="/demo/pedidos#pedidos-ativos">Ver todos os pedidos ativos</Link>
                    </Button>
                </div>
            )}
        </section>
    );
}
