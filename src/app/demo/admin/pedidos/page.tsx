import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentDemoSession } from "@/lib/demo-session-cookie";
import { formatCurrency } from "@/lib/format-currency";
import { getDemoAdminOrders } from "@/services/order";
import { getOrderPaymentStatusLabel, orderStatusLabels } from "@/data/order-status";
import { OrdersListRefresh } from "@/components/demo/admin/orders-list-refresh";

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
});

export default async function Page() {
    const session = await getCurrentDemoSession();

    if (!session) {
        redirect("/");
    }

    const orders = await getDemoAdminOrders();

    return (
        <main className="w-full max-w-4xl mx-auto px-4 py-8 space-y-6">
            <header className="space-y-2">
                <h1 className="text-2xl font-semibold">Pedidos da Demo</h1>

                <p className="text-sm text-muted-foreground">
                    Pedidos exclusivos desta demonstração. Horários de Brasília.
                </p>

                <OrdersListRefresh
                    key={session.contextId}
                    initialState={{
                        contextId: session.contextId,
                        orders: orders.map((order) => ({
                            id: order.id,
                            status: order.status,
                            paymentStatus: order.paymentStatus,
                            version: order.version,
                            updatedAt: order.updatedAt.toISOString(),
                        })),
                    }}
                />

                <Link href="/demo" className="inline-block text-sm underline">
                    Voltar para a Demo
                </Link>
            </header>

            {orders.length === 0 ? (
                <p className="rounded-lg border p-4 text-sm text-muted-foreground">
                    Nenhum pedido encontrado nesta demonstração.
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
                                href={`/demo/admin/pedidos/${order.id}`}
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
