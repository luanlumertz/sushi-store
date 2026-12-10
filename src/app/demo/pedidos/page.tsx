import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { formatCurrency } from "@/utils/format-currency";
import { getDemoCustomerOrders } from "@/services/orders/customer-orders";
import { getOrderPaymentStatusLabel, orderStatusLabels } from "@/data/order-status-labels";
import { getLinkableDemoOrders } from "@/services/orders/order-linking";
import { LinkOrdersForm } from "@/components/demo/orders/link-orders-form";
import { OrdersListRefresh } from "@/components/orders/orders-list-refresh";

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
});

export default async function Page() {
    const demoSession = await getCurrentDemoSession();

    if (!demoSession) {
        redirect("/");
    }

    const customerSession = await auth();

    const customer =
        customerSession?.user.contextId === demoSession.contextId &&
        customerSession.user.role === "CUSTOMER"
            ? customerSession.user
            : null;

    const orders = customer ? await getDemoCustomerOrders(demoSession.contextId, customer.id) : [];
    const linkableOrders = customer
        ? await getLinkableDemoOrders(demoSession.contextId, customer.id)
        : [];

    return (
        <main className="w-full max-w-4xl mx-auto px-4 py-8 space-y-6">
            <header className="space-y-2">
                <h1 className="text-2xl font-semibold">Meus pedidos</h1>

                <p className="text-sm text-muted-foreground">
                    Histórico da sua conta nesta demonstração. Horários de Brasília.
                </p>

                <Link href="/demo" className="inline-block text-sm underline">
                    Voltar para a Demo
                </Link>
            </header>

            {customer && (
                <>
                    <OrdersListRefresh
                        key={`refresh:${demoSession.contextId}:${customer.id}`}
                        endpoint={`/api/demo/pedidos?contextId=${demoSession.contextId}&userId=${customer.id}`}
                        initialState={{
                            contextId: demoSession.contextId,
                            orders: [...orders, ...linkableOrders].map((order) => ({
                                id: order.id,
                                status: order.status,
                                paymentStatus: order.paymentStatus,
                                version: order.version,
                                updatedAt: order.updatedAt.toISOString(),
                            })),
                        }}
                    />
                    <LinkOrdersForm
                        key={`link:${demoSession.contextId}:${customer.id}`}
                        contextId={demoSession.contextId}
                        userId={customer.id}
                        email={customer.email ?? ""}
                        orders={linkableOrders}
                    />
                </>
            )}

            {!customer ? (
                <section className="rounded-lg border p-4 space-y-4">
                    <p>Entre na sua conta ou crie uma para consultar seu histórico de pedidos.</p>

                    <nav className="flex flex-wrap gap-4 text-sm">
                        <Link href="/demo/login" className="underline">
                            Entrar
                        </Link>

                        <Link href="/demo/cadastro" className="underline">
                            Criar conta
                        </Link>
                    </nav>
                </section>
            ) : orders.length === 0 ? (
                <p className="rounded-lg border p-4 text-sm text-muted-foreground">
                    Nenhum pedido vinculado à sua conta nesta demonstração.
                </p>
            ) : (
                <ul className="space-y-4">
                    {orders.map((order) => (
                        <li key={order.id} className="rounded-lg border p-4 space-y-2">
                            <h2 className="font-semibold break-all">Pedido {order.id}</h2>

                            <p>{order.restaurantName}</p>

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
        </main>
    );
}
