import Link from "next/link";
import { formatCurrency } from "@/utils/format-currency";
import { getOrderPaymentStatusLabel, orderStatusLabels } from "@/data/order-status-labels";
import { OrdersListRefresh } from "@/components/orders/orders-list-refresh";
import type { AdminOrderListItem } from "@/services/orders/admin-order";
import type { AdminOrderFilters } from "@/schemas/order";
import { getOrderFiltersQuery } from "@/utils/search-params/parse-order-search-params";
import { OrderFilters } from "@/components/admin/orders/order-filters";

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
});

type Props = {
    mode: "STORE" | "DEMO";
    contextId: string;
    orders: AdminOrderListItem[];
    filters: AdminOrderFilters;
};

export function InvalidOrderFilters({ mode, message }: { mode: Props["mode"]; message: string }) {
    const basePath = mode === "STORE" ? "/admin/pedidos" : "/demo/admin/pedidos";
    return (
        <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8">
            <h1 className="text-2xl font-semibold">
                Pedidos da {mode === "STORE" ? "Loja" : "Demo"}
            </h1>
            <p role="alert">Não foi possível aplicar os filtros informados. {message}</p>
            <Link href={basePath} className="inline-block text-sm underline">
                Limpar filtros
            </Link>
        </main>
    );
}

export function AdminOrdersList({ mode, contextId, orders, filters }: Props) {
    const isStore = mode === "STORE";
    const basePath = isStore ? "/admin/pedidos" : "/demo/admin/pedidos";
    const apiPath = isStore ? "/api/admin/pedidos" : "/api/demo/admin/pedidos";
    const query = getOrderFiltersQuery(filters);
    return (
        <main className="w-full max-w-4xl mx-auto px-4 py-8 space-y-6">
            <header className="space-y-2">
                <h1 className="text-2xl font-semibold">Pedidos da {isStore ? "Loja" : "Demo"}</h1>

                <p className="text-sm text-muted-foreground">
                    {isStore
                        ? "Pedidos oficiais da Loja. Horários de Brasília."
                        : "Pedidos exclusivos desta demonstração. Horários de Brasília."}
                </p>

                <OrdersListRefresh
                    key={`${contextId}:${query}`}
                    endpoint={`${apiPath}${query ? `?${query}` : ""}`}
                    initialState={{
                        contextId: contextId,
                        orders: orders.map((order) => ({
                            id: order.id,
                            status: order.status,
                            paymentStatus: order.paymentStatus,
                            version: order.version,
                            updatedAt: order.updatedAt.toISOString(),
                        })),
                    }}
                />

                <Link
                    href={isStore ? "/admin" : "/demo/admin"}
                    className="inline-block text-sm underline"
                >
                    Voltar para a administração
                </Link>
            </header>

            <OrderFilters key={query} basePath={basePath} filters={filters} />

            {orders.length === 0 ? (
                <p className="rounded-lg border p-4 text-sm text-muted-foreground">
                    {query
                        ? "Nenhum pedido corresponde aos filtros informados."
                        : isStore
                          ? "Nenhum pedido encontrado na Loja."
                          : "Nenhum pedido encontrado nesta demonstração."}
                </p>
            ) : (
                <ul className="space-y-4">
                    {orders.map((order) => (
                        <li key={order.id} className="rounded-lg border p-4 space-y-2">
                            <h2 className="font-semibold break-all">Pedido {order.id}</h2>

                            <p className="wrap-break-word">Cliente: {order.customerName}</p>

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
                                href={`${basePath}/${order.id}`}
                                className="inline-block text-sm underline"
                            >
                                Ver detalhes
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </main>
    );
}
