import Link from "next/link";
import { AdminPageHeading } from "@/components/admin/admin-page-heading";
import { OrderFilters } from "@/components/admin/orders/order-filters";
import { AdminOrderRows } from "@/components/admin/orders/order-rows";
import { OrdersListRefresh } from "@/components/orders/orders-list-refresh";
import { Button } from "@/components/ui/button";
import type { AdminOrderListItem } from "@/services/orders/admin-order";
import type { AdminOrderFilters } from "@/schemas/order";
import { getOrderFiltersQuery } from "@/utils/search-params/parse-order-search-params";

type Props = {
    mode: "STORE" | "DEMO";
    contextId: string;
    orders: AdminOrderListItem[];
    filters: AdminOrderFilters;
};

export function InvalidOrderFilters({ mode, message }: { mode: Props["mode"]; message: string }) {
    const basePath = mode === "STORE" ? "/admin/pedidos" : "/demo/admin/pedidos";
    return (
        <main className="space-y-6 px-5 py-6 sm:p-8">
            <AdminPageHeading title="Pedidos" />
            <section className="section-card space-y-4">
                <p role="alert" className="text-sm text-destructive">
                    Não foi possível aplicar os filtros informados. {message}
                </p>
                <Button asChild variant="outline">
                    <Link href={basePath}>Limpar filtros</Link>
                </Button>
            </section>
        </main>
    );
}

export function AdminOrdersList({ mode, contextId, orders, filters }: Props) {
    const isStore = mode === "STORE";
    const basePath = isStore ? "/admin/pedidos" : "/demo/admin/pedidos";
    const apiPath = isStore ? "/api/admin/pedidos" : "/api/demo/admin/pedidos";
    const query = getOrderFiltersQuery(filters);

    return (
        <main className="space-y-6 px-5 py-6 sm:p-8">
            <AdminPageHeading
                title="Pedidos"
                description={
                    isStore
                        ? "Acompanhe os pedidos da Loja. Horários de Brasília."
                        : "Acompanhe os pedidos desta demonstração. Horários de Brasília."
                }
            />
            <OrderFilters key={query} basePath={basePath} filters={filters} />

            <section className="section-card space-y-4">
                <h2 className="text-lg font-semibold">
                    {orders.length === 1
                        ? "1 pedido encontrado"
                        : `${orders.length} pedidos encontrados`}
                </h2>
                {orders.length === 0 ? (
                    <p className="rounded-lg bg-muted/55 p-4 text-sm text-muted-foreground">
                        {query
                            ? "Nenhum pedido corresponde aos filtros informados."
                            : isStore
                              ? "Nenhum pedido encontrado na Loja."
                              : "Nenhum pedido encontrado nesta demonstração."}
                    </p>
                ) : (
                    <AdminOrderRows orders={orders} basePath={basePath} />
                )}
                <OrdersListRefresh
                    key={`${contextId}:${query}`}
                    endpoint={`${apiPath}${query ? `?${query}` : ""}`}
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
                    showReloadButton
                />
            </section>
        </main>
    );
}
