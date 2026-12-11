import "server-only";

import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { redirect } from "next/navigation";
import { ContextStoresProvider } from "@/components/providers/context-stores-provider";
import { Suspense } from "react";
import { TabsSkeleton } from "@/components/products/skeleton";
import { ProductsTab } from "@/components/products/tab";
import { Footer } from "@/components/layout/footer";
import { RestoreDemoButton } from "@/components/demo/session/restore-demo-button";
import Link from "next/link";
import { getDemoStoreSettings } from "@/services/store/store-settings";
import { auth } from "@/auth";
import { logoutDemoCustomerAction } from "@/app/actions/demo/auth";
import { Button } from "@/components/ui/button";
import { getLinkableDemoOrders } from "@/services/orders/order-linking";
import { RestaurantInformation } from "@/components/restaurant-information";
import { DemoActiveOrders } from "@/components/demo/orders/active-orders";
import { getDemoActiveOrders } from "@/services/orders/customer-orders";

const Page = async () => {
    const session = await getCurrentDemoSession();

    if (!session) {
        redirect("/");
    }

    const settings = await getDemoStoreSettings();

    const customerSession = await auth();

    const customer =
        customerSession?.user.contextId === session.contextId &&
        customerSession.user.role === "CUSTOMER"
            ? customerSession.user
            : null;

    const [linkableOrders, activeOrders] = await Promise.all([
        customer ? getLinkableDemoOrders(session.contextId, customer.id) : [],
        getDemoActiveOrders(session.contextId, customer?.id),
    ]);
    if (activeOrders === null) redirect("/demo");

    return (
        <>
            <ContextStoresProvider contextKey={`DEMO:${settings.contextId}`}>
                <main className="site-container space-y-6 py-5 md:py-12">
                    <div className="space-y-2">
                        <p className="page-kicker">SUSHI STORE · DEMO</p>
                        <h1 className="page-title">Monte seu pedido de teste.</h1>
                        <p className="text-muted-foreground">
                            Explore o cardápio e experimente o fluxo completo da sua sessão.
                        </p>
                    </div>

                    <RestaurantInformation settings={settings} />

                    <section
                        aria-label="Conta do cliente"
                        className="my-4 flex flex-wrap items-center gap-4"
                    >
                        {customer ? (
                            <>
                                <p>Olá, {customer.name ?? "cliente"}.</p>

                                <form
                                    action={logoutDemoCustomerAction.bind(null, session.contextId)}
                                >
                                    <Button type="submit" variant="outline">
                                        Sair da conta
                                    </Button>
                                </form>
                            </>
                        ) : (
                            <>
                                <Button asChild variant="outline">
                                    <Link href="/demo/login">Entrar na conta</Link>
                                </Button>
                                <Button asChild variant="outline">
                                    <Link href="/demo/cadastro">Criar conta</Link>
                                </Button>
                            </>
                        )}
                    </section>

                    {customer && linkableOrders.length > 0 && (
                        <p
                            role="status"
                            className="rounded-xl bg-info p-4 text-sm text-info-foreground"
                        >
                            Você tem {linkableOrders.length} pedido(s) ativo(s) feitos sem login
                            nesta sessão.{" "}
                            <Link href="/demo/pedidos#link-orders-title" className="underline">
                                Escolher pedidos para vincular à conta
                            </Link>
                        </p>
                    )}

                    <DemoActiveOrders
                        contextId={session.contextId}
                        userId={customer?.id}
                        orders={activeOrders}
                    />

                    <div className="my-4 flex flex-wrap items-center gap-4">
                        <RestoreDemoButton contextId={settings.contextId} />
                    </div>

                    <Suspense fallback={<TabsSkeleton />}>
                        <ProductsTab mode="DEMO" contextId={settings.contextId} />
                    </Suspense>
                </main>
                <Footer />
            </ContextStoresProvider>
        </>
    );
};

export default Page;
