import Link from "next/link";
import { ActiveOrdersDisclosure } from "@/components/orders/active-orders-disclosure";
import { OrdersListRefresh } from "@/components/orders/orders-list-refresh";
import { CustomerOrderCard } from "@/components/orders/customer-order-card";
import { Button } from "@/components/ui/button";
import type { CustomerOrderListItem } from "@/services/orders/customer-orders";
import { cn } from "@/utils/cn";

type Props = {
    ordersPath?: "/demo/pedidos" | "/pedidos";
    contextId: string;
    userId?: string;
    orders: CustomerOrderListItem[];
    limit?: number;
    showRefresh?: boolean;
    filtersQuery?: string;
    collapseStorageKey?: string;
    className?: string;
};

export function CustomerActiveOrders({
    ordersPath = "/demo/pedidos",
    contextId,
    userId,
    orders,
    limit,
    showRefresh = true,
    filtersQuery,
    collapseStorageKey,
    className,
}: Props) {
    const params = new URLSearchParams(filtersQuery);
    params.set("contextId", contextId);
    if (userId) params.set("userId", userId);
    const query = params.toString();
    const visibleOrders = orders.slice(0, limit ?? orders.length);
    const remaining = orders.length - visibleOrders.length;

    const title = "Pedidos ativos";
    const titleId = "pedidos-ativos-titulo";
    const content = (
        <>
            <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-2">
                    {!collapseStorageKey && (
                        <h2 id={titleId} className="text-xl font-semibold">
                            {title}
                        </h2>
                    )}
                    <p className="text-sm text-muted-foreground">
                        Retome o acompanhamento dos pedidos em andamento. Horários de Brasília.
                    </p>
                    {showRefresh && ordersPath === "/demo/pedidos" && (
                        <OrdersListRefresh
                            key={`active:${query}`}
                            endpoint={`/api/demo/pedidos/ativos?${query}`}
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
                </div>
                {remaining > 0 && (
                    <div className="flex flex-col items-start gap-1.5 sm:shrink-0 sm:items-end">
                        <Button asChild variant="outline">
                            <Link href={`${ordersPath}#pedidos-ativos`}>
                                Ver todos os pedidos ativos
                            </Link>
                        </Button>
                        <p className="text-sm text-muted-foreground">
                            +{remaining}{" "}
                            {remaining === 1 ? "pedido em andamento" : "pedidos em andamento"}
                        </p>
                    </div>
                )}
            </header>

            {orders.length > 0 && (
                <ul className="grid gap-5 sm:grid-cols-2">
                    {visibleOrders.map((order) => (
                        <CustomerOrderCard key={order.id} order={order} ordersPath={ordersPath} />
                    ))}
                </ul>
            )}
        </>
    );

    return (
        <section
            hidden={orders.length === 0}
            id="pedidos-ativos"
            aria-labelledby={titleId}
            className={cn("scroll-mt-40 space-y-4", className)}
        >
            {collapseStorageKey ? (
                <ActiveOrdersDisclosure
                    storageKey={collapseStorageKey}
                    headingId={titleId}
                    title={title}
                >
                    {content}
                </ActiveOrdersDisclosure>
            ) : (
                content
            )}
        </section>
    );
}
