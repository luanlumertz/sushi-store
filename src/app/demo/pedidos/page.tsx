import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { getDemoActiveOrders, getDemoCustomerOrders } from "@/services/orders/customer-orders";
import { getLinkableDemoOrders } from "@/services/orders/order-linking";
import { LinkOrdersForm } from "@/components/demo/orders/link-orders-form";
import { OrdersListRefresh } from "@/components/orders/orders-list-refresh";
import { DemoOrderCard, isActiveCustomerOrder } from "@/components/demo/orders/order-card";
import { DemoActiveOrders } from "@/components/demo/orders/active-orders";
import { CustomerPhoto } from "@/components/demo/customer-photo";
import { Footer } from "@/components/layout/footer";
import { BackLink } from "@/components/layout/back-navigation";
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

    const [orders, linkableOrders, activeOrders] = await Promise.all([
        customer ? getDemoCustomerOrders(demoSession.contextId, customer.id) : [],
        customer ? getLinkableDemoOrders(demoSession.contextId, customer.id) : [],
        getDemoActiveOrders(demoSession.contextId, customer?.id),
    ]);
    if (activeOrders === null) redirect("/demo/pedidos");

    const previous = orders.filter((order) => !isActiveCustomerOrder(order));
    const showGuestHelp = activeOrders.length === 0 && orders.length === 0;

    return (
        <>
            <main className="site-container space-y-6 py-5 md:py-12">
                <header className="space-y-2">
                    <h1 className="page-title">Meus pedidos</h1>
                    <p className="text-muted-foreground">
                        {customer
                            ? "Acompanhe os pedidos ativos e o histórico da sua conta nesta Demo."
                            : "Acompanhe os pedidos ativos desta sessão Demo."}{" "}
                        Horários de Brasília.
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
                        (showGuestHelp || linkableOrders.length > 0) && "lg:grid-cols-[2fr_1fr]",
                    )}
                >
                    <div className="min-w-0 space-y-6">
                        <DemoActiveOrders
                            contextId={demoSession.contextId}
                            userId={customer?.id}
                            orders={activeOrders}
                            showRefresh={!customer}
                        />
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
                        ) : showGuestHelp ? (
                            <section className="section-card min-w-0 space-y-4">
                                <h2 className="text-xl font-semibold">
                                    Ainda não há pedidos por aqui
                                </h2>
                                <CustomerPhoto />
                                <p className="text-muted-foreground">
                                    Explore o cardápio. Seus pedidos vinculados a esta conta
                                    aparecerão aqui.
                                </p>
                                <Button asChild className="w-full">
                                    <Link href="/demo">Explorar cardápio</Link>
                                </Button>
                            </section>
                        ) : previous.length > 0 ? (
                            <section
                                aria-labelledby="previous-orders-heading"
                                className="space-y-4"
                            >
                                <h2 id="previous-orders-heading" className="text-xl font-semibold">
                                    Pedidos anteriores
                                </h2>
                                <ul className="grid gap-5 sm:grid-cols-2">
                                    {previous.map((order) => (
                                        <DemoOrderCard key={order.id} order={order} />
                                    ))}
                                </ul>
                            </section>
                        ) : null}
                    </div>

                    {customer && linkableOrders.length > 0 ? (
                        <LinkOrdersForm
                            key={`link:${demoSession.contextId}:${customer.id}`}
                            contextId={demoSession.contextId}
                            userId={customer.id}
                            email={customer.email ?? ""}
                            orders={linkableOrders}
                        />
                    ) : (
                        showGuestHelp && (
                            <aside className="section-card space-y-4">
                                <h2 className="text-xl font-semibold">Fez um pedido sem entrar?</h2>
                                <p className="text-muted-foreground">
                                    Os pedidos ativos feitos nesta sessão aparecem aqui.
                                </p>
                                <BackLink href="/demo">Voltar para o cardápio</BackLink>
                            </aside>
                        )
                    )}
                </div>
            </main>
            <Footer />
        </>
    );
}
