import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { getDemoActiveOrders, getDemoCustomerOrders } from "@/services/orders/customer-orders";
import { getLinkableDemoOrders } from "@/services/orders/order-linking";
import { LinkOrdersForm } from "@/components/demo/orders/link-orders-form";
import { OrdersListRefresh } from "@/components/orders/orders-list-refresh";
import { OrderFilters } from "@/components/orders/order-filters";
import { DemoOrderCard, isActiveCustomerOrder } from "@/components/demo/orders/order-card";
import { DemoActiveOrders } from "@/components/demo/orders/active-orders";
import { CustomerPhoto } from "@/components/demo/customer-photo";
import { Footer } from "@/components/layout/footer";
import { BackLink } from "@/components/layout/back-navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import {
    getOrderFiltersQuery,
    parseOrderSearchParams,
} from "@/utils/search-params/parse-order-search-params";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const ordersPath = "/demo/pedidos";

export default async function Page({ searchParams }: Props) {
    const demoSession = await getCurrentDemoSession();
    if (!demoSession) redirect("/");

    const parsedFilters = parseOrderSearchParams(await searchParams);
    if (!parsedFilters.success) {
        return (
            <>
                <main className="site-container space-y-6 py-5 md:py-12">
                    <h1 className="page-title">Meus pedidos</h1>
                    <section className="section-card space-y-4">
                        <p role="alert" className="text-sm text-destructive">
                            Não foi possível aplicar os filtros.{" "}
                            {parsedFilters.error.issues[0]?.message}
                        </p>
                        <Button asChild variant="outline">
                            <Link href={ordersPath}>Limpar filtros</Link>
                        </Button>
                    </section>
                </main>
                <Footer />
            </>
        );
    }
    const filters = parsedFilters.data;
    const filtersQuery = getOrderFiltersQuery(filters);

    const customerSession = await auth();
    const customer =
        customerSession?.user.contextId === demoSession.contextId &&
        customerSession.user.role === "CUSTOMER"
            ? customerSession.user
            : null;

    const [orders, linkableOrders, activeOrders] = await Promise.all([
        customer ? getDemoCustomerOrders(demoSession.contextId, customer.id, filters) : [],
        customer ? getLinkableDemoOrders(demoSession.contextId, customer.id) : [],
        getDemoActiveOrders(demoSession.contextId, customer?.id, filters),
    ]);
    if (activeOrders === null)
        redirect(filtersQuery ? `${ordersPath}?${filtersQuery}` : ordersPath);

    const previous = orders.filter((order) => !isActiveCustomerOrder(order));
    const hasNoOrders = activeOrders.length === 0 && orders.length === 0;
    const showGuestHelp = hasNoOrders && !filtersQuery;
    const refreshParams = new URLSearchParams(filtersQuery);
    refreshParams.set("contextId", demoSession.contextId);
    if (customer) refreshParams.set("userId", customer.id);
    const refreshQuery = refreshParams.toString();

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
                            key={`refresh:${refreshQuery}`}
                            endpoint={`/api/demo/pedidos?${refreshQuery}`}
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

                <OrderFilters
                    key={filtersQuery}
                    basePath={ordersPath}
                    filters={filters}
                    searchPlaceholder="Código do pedido"
                />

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
                            filtersQuery={filtersQuery}
                        />
                        {hasNoOrders && filtersQuery && (
                            <p className="section-card text-sm text-muted-foreground">
                                Nenhum pedido corresponde aos filtros informados.
                            </p>
                        )}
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
