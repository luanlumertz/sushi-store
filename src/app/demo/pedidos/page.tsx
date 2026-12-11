import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { getDemoCustomerOrders } from "@/services/orders/customer-orders";
import { getLinkableDemoOrders } from "@/services/orders/order-linking";
import { LinkOrdersForm } from "@/components/demo/orders/link-orders-form";
import { OrdersListRefresh } from "@/components/orders/orders-list-refresh";
import { DemoOrderCard, isActiveCustomerOrder } from "@/components/demo/orders/order-card";
import { CustomerPhoto } from "@/components/demo/customer-photo";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";

export default async function Page() {
    const demoSession = await getCurrentDemoSession();
    if (!demoSession) redirect("/");

    const customerSession = await auth();
    const customer =
        customerSession?.user.contextId === demoSession.contextId &&
        customerSession.user.role === "CUSTOMER"
            ? customerSession.user
            : null;

    const [orders, linkableOrders] = customer
        ? await Promise.all([
              getDemoCustomerOrders(demoSession.contextId, customer.id),
              getLinkableDemoOrders(demoSession.contextId, customer.id),
          ])
        : [[], []];
    const active = orders.filter(isActiveCustomerOrder);
    const previous = orders.filter((order) => !isActiveCustomerOrder(order));

    return (
        <>
            <main className="site-container space-y-6 py-5 md:py-12">
                <header className="space-y-2">
                    <h1 className="page-title">Meus pedidos</h1>
                    <p className="text-muted-foreground">
                        Histórico da sua conta nesta demonstração. Horários de Brasília.
                    </p>
                    {customer && (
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
                    )}
                </header>

                <div
                    className={cn(
                        "grid items-start gap-6",
                        (!customer || linkableOrders.length > 0 || orders.length === 0) &&
                            "lg:grid-cols-[2fr_1fr]",
                    )}
                >
                    {!customer ? (
                        <section className="section-card space-y-4">
                            <h2 className="text-xl font-semibold">Consulte seu histórico</h2>
                            <p className="text-muted-foreground">
                                Entre na sua conta ou crie uma para consultar seus pedidos nesta
                                Demo.
                            </p>
                            <div className="flex flex-wrap gap-3">
                                <Button asChild>
                                    <Link href="/demo/login">Entrar</Link>
                                </Button>
                                <Button asChild variant="outline">
                                    <Link href="/demo/cadastro">Criar conta</Link>
                                </Button>
                            </div>
                        </section>
                    ) : orders.length === 0 ? (
                        <section className="section-card min-w-0 space-y-4">
                            <h2 className="text-xl font-semibold">Ainda não há pedidos por aqui</h2>
                            <CustomerPhoto />
                            <p className="text-muted-foreground">
                                Explore o cardápio. Seus pedidos vinculados a esta conta aparecerão
                                aqui.
                            </p>
                            <Button asChild className="w-full">
                                <Link href="/demo">Explorar cardápio</Link>
                            </Button>
                        </section>
                    ) : (
                        <div className="min-w-0 space-y-6">
                            {active.length > 0 && (
                                <section
                                    aria-labelledby="active-orders-heading"
                                    className="space-y-4"
                                >
                                    <h2
                                        id="active-orders-heading"
                                        className="text-xl font-semibold"
                                    >
                                        Em andamento
                                    </h2>
                                    <ul className="grid gap-5 sm:grid-cols-2">
                                        {active.map((order) => (
                                            <DemoOrderCard key={order.id} order={order} />
                                        ))}
                                    </ul>
                                </section>
                            )}
                            {previous.length > 0 && (
                                <section
                                    aria-labelledby="previous-orders-heading"
                                    className="space-y-4"
                                >
                                    <h2
                                        id="previous-orders-heading"
                                        className="text-xl font-semibold"
                                    >
                                        Pedidos anteriores
                                    </h2>
                                    <ul className="grid gap-5 sm:grid-cols-2">
                                        {previous.map((order) => (
                                            <DemoOrderCard key={order.id} order={order} />
                                        ))}
                                    </ul>
                                </section>
                            )}
                        </div>
                    )}

                    {customer && linkableOrders.length > 0 ? (
                        <LinkOrdersForm
                            key={`link:${demoSession.contextId}:${customer.id}`}
                            contextId={demoSession.contextId}
                            userId={customer.id}
                            email={customer.email ?? ""}
                            orders={linkableOrders}
                        />
                    ) : (
                        (!customer || orders.length === 0) && (
                            <aside className="section-card space-y-4">
                                <h2 className="text-xl font-semibold">Fez um pedido sem entrar?</h2>
                                <p className="text-muted-foreground">
                                    Seus pedidos ativos aparecem na página inicial desta sessão.
                                </p>
                                <Button asChild className="w-full">
                                    <Link href="/demo#pedidos-ativos">Voltar para a Demo</Link>
                                </Button>
                            </aside>
                        )
                    )}
                </div>
            </main>
            <Footer />
        </>
    );
}
