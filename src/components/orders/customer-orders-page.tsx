import Link from "next/link";
import { redirect } from "next/navigation";
import type { ContextType } from "@/generated/prisma/client";
import { getCustomerContext } from "@/lib/auth/customer-context";
import { getCurrentCustomer } from "@/lib/auth/customer-session";
import { getDemoActiveOrders, getCustomerOrders } from "@/services/orders/customer-orders";
import { getLinkableDemoOrders } from "@/services/orders/order-linking";
import { LinkOrdersForm } from "@/components/demo/orders/link-orders-form";
import { OrdersListRefresh } from "@/components/orders/orders-list-refresh";
import { CustomerOrderFilters } from "@/components/orders/customer-order-filters";
import { CustomerOrderCard, isActiveCustomerOrder } from "@/components/orders/customer-order-card";
import { CustomerActiveOrders } from "@/components/orders/customer-active-orders";
import { CustomerPhoto } from "@/components/account/customer-photo";
import { Footer } from "@/components/layout/footer";
import { BackLink } from "@/components/layout/back-navigation";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MAX_ORDER_SEARCH_LENGTH } from "@/schemas/order";
import { cn } from "@/utils/cn";
import {
    getOrderFiltersQuery,
    parseOrderSearchParams,
} from "@/utils/search-params/parse-order-search-params";

export type CustomerOrdersPageProps = {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
};
const filtersFormId = "customer-order-filters";
// O cabeçalho e os cards usam as mesmas linhas do filtro no desktop.
const firstOrderSectionClass =
    "lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:grid lg:grid-rows-subgrid lg:space-y-0";
const calendarDate = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
});

export async function CustomerOrdersPage({
    type,
    searchParams,
}: CustomerOrdersPageProps & { type: ContextType }) {
    const isDemo = type === "DEMO";
    const homePath = isDemo ? "/demo" : "/";
    const ordersPath = isDemo ? "/demo/pedidos" : "/pedidos";
    const context = await getCustomerContext(type);
    if (!context) redirect("/");
    const { contextId } = context;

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

    const customer = (await getCurrentCustomer(type))?.user;
    const [orders, linkableOrders, demoActiveOrders] = await Promise.all([
        customer ? getCustomerOrders(type, contextId, customer.id, filters) : [],
        isDemo && customer ? getLinkableDemoOrders(contextId, customer.id) : [],
        isDemo ? getDemoActiveOrders(contextId, customer?.id, filters) : [],
    ]);
    const activeOrders = isDemo ? demoActiveOrders : orders.filter(isActiveCustomerOrder);
    if (activeOrders === null)
        redirect(filtersQuery ? `${ordersPath}?${filtersQuery}` : ordersPath);

    const previous = orders.filter((order) => !isActiveCustomerOrder(order));
    const hasActiveOrders = activeOrders.length > 0;
    const hasOrderCards = hasActiveOrders || previous.length > 0;
    const hasNoOrders = !hasActiveOrders && orders.length === 0;
    const showGuestHelp = hasNoOrders && !filtersQuery;
    const canFilterOrders = isDemo || Boolean(customer);
    const refreshParams = new URLSearchParams(filtersQuery);
    refreshParams.set("contextId", contextId);
    if (customer) refreshParams.set("userId", customer.id);
    const refreshQuery = refreshParams.toString();

    return (
        <>
            <main className="site-container space-y-6 py-5 md:py-12">
                <header className="space-y-2">
                    <h1 className="page-title">Meus pedidos</h1>
                    <p className="text-muted-foreground">
                        {isDemo && !customer
                            ? "Acompanhe os pedidos ativos desta sessão Demo."
                            : "Acompanhe os pedidos ativos e o histórico da sua conta."}{" "}
                        Horários de Brasília.
                    </p>
                    {isDemo && customer && (
                        <OrdersListRefresh
                            key={`refresh:${refreshQuery}`}
                            endpoint={`/api/demo/pedidos?${refreshQuery}`}
                            initialState={{
                                contextId,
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

                {canFilterOrders && (
                    <Field key={filtersQuery} className="max-w-xl">
                        <FieldLabel htmlFor="customer-order-search">Buscar pedido</FieldLabel>
                        <div className="flex items-center gap-2">
                            <Input
                                id="customer-order-search"
                                name="search"
                                form={filtersFormId}
                                type="search"
                                placeholder="Código do pedido"
                                maxLength={MAX_ORDER_SEARCH_LENGTH}
                                defaultValue={filters.search ?? ""}
                            />
                            <Button type="submit" form={filtersFormId} variant="outline">
                                Buscar
                            </Button>
                        </div>
                    </Field>
                )}

                <div
                    className={cn(
                        "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,19rem)]",
                        hasOrderCards && "lg:grid-rows-[auto_auto_1fr] lg:gap-y-4",
                    )}
                >
                    {canFilterOrders && (
                        <aside
                            className={cn(
                                "min-w-0 space-y-5 lg:col-start-2",
                                hasOrderCards ? "lg:row-span-2 lg:row-start-2" : "lg:row-start-1",
                            )}
                        >
                            <CustomerOrderFilters
                                key={filtersQuery}
                                id={filtersFormId}
                                basePath={ordersPath}
                                filters={filters}
                                today={calendarDate.format(new Date())}
                                hasFilters={Boolean(filtersQuery)}
                            />
                            {customer && linkableOrders.length > 0 ? (
                                <LinkOrdersForm
                                    key={`link:${contextId}:${customer.id}`}
                                    contextId={contextId}
                                    userId={customer.id}
                                    email={customer.email ?? ""}
                                    orders={linkableOrders}
                                />
                            ) : (
                                isDemo &&
                                showGuestHelp && (
                                    <section className="section-card space-y-4">
                                        <h2 className="text-xl font-semibold">
                                            Fez um pedido sem entrar?
                                        </h2>
                                        <p className="text-muted-foreground">
                                            Os pedidos ativos feitos nesta sessão aparecem aqui.
                                        </p>
                                        <BackLink href={homePath}>Voltar para o cardápio</BackLink>
                                    </section>
                                )
                            )}
                        </aside>
                    )}

                    <div className="min-w-0 space-y-6 lg:contents lg:space-y-0">
                        <CustomerActiveOrders
                            ordersPath={ordersPath}
                            contextId={contextId}
                            userId={customer?.id}
                            orders={activeOrders}
                            showRefresh={!customer}
                            filtersQuery={filtersQuery}
                            className={
                                hasActiveOrders ? cn("min-w-0", firstOrderSectionClass) : undefined
                            }
                        />
                        {previous.length > 0 && (
                            <section
                                aria-labelledby="previous-orders-heading"
                                className={cn(
                                    "min-w-0 space-y-4 lg:col-start-1",
                                    hasActiveOrders
                                        ? "lg:row-start-3 lg:mt-2"
                                        : firstOrderSectionClass,
                                )}
                            >
                                <h2 id="previous-orders-heading" className="text-xl font-semibold">
                                    Pedidos anteriores
                                </h2>
                                <ul className="grid gap-5 sm:grid-cols-2">
                                    {previous.map((order) => (
                                        <CustomerOrderCard
                                            key={order.id}
                                            order={order}
                                            ordersPath={ordersPath}
                                        />
                                    ))}
                                </ul>
                            </section>
                        )}
                        {(hasNoOrders || !customer) && (
                            <div
                                className={cn(
                                    "min-w-0 space-y-6 lg:col-start-1",
                                    hasActiveOrders ? "lg:row-start-3 lg:mt-2" : "lg:row-start-1",
                                )}
                            >
                                {canFilterOrders && hasNoOrders && filtersQuery && (
                                    <p className="section-card text-sm text-muted-foreground">
                                        Nenhum pedido corresponde aos filtros informados.
                                    </p>
                                )}
                                {!customer ? (
                                    <section className="section-card space-y-4">
                                        <h2 className="text-xl font-semibold">
                                            Consulte seu histórico
                                        </h2>
                                        <p className="text-muted-foreground">
                                            Entre na sua conta ou crie uma para consultar seus
                                            pedidos.
                                        </p>
                                        <div className="flex flex-wrap gap-3">
                                            <Button asChild>
                                                <Link href={isDemo ? "/demo/login" : "/login"}>
                                                    Entrar
                                                </Link>
                                            </Button>
                                            <Button asChild variant="outline">
                                                <Link
                                                    href={isDemo ? "/demo/cadastro" : "/cadastro"}
                                                >
                                                    Criar conta
                                                </Link>
                                            </Button>
                                        </div>
                                    </section>
                                ) : (
                                    showGuestHelp && (
                                        <section className="section-card min-w-0 space-y-4">
                                            <h2 className="text-xl font-semibold">
                                                Ainda não há pedidos por aqui
                                            </h2>
                                            <CustomerPhoto />
                                            <p className="text-muted-foreground">
                                                Explore o cardápio. Seus pedidos vinculados a esta
                                                conta aparecerão aqui.
                                            </p>
                                            <Button asChild className="w-full">
                                                <Link href={homePath}>Explorar cardápio</Link>
                                            </Button>
                                        </section>
                                    )
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </main>
            <Footer />
        </>
    );
}
