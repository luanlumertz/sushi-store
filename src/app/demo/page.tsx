import "server-only";

import { getCurrentDemoSession } from "@/lib/demo-session-cookie";
import { redirect } from "next/navigation";
import { ContextStoresProvider } from "@/components/context-stores-provider";
import { Header } from "@/components/header";
import { Suspense } from "react";
import { TabsSkeleton } from "@/components/products/skeleton";
import { ProductsTab } from "@/components/products/tab";
import { Footer } from "@/components/footer";
import { RestoreDemoButton } from "@/components/demo/restore-demo-button";
import Link from "next/link";
import { getDemoStoreSettings } from "@/services/store-settings";
import { DemoCartReview } from "@/components/checkout/demo-cart-review";
import { auth } from "@/auth";
import { logoutDemoCustomerAction } from "@/app/actions/demo-auth";
import { Button } from "@/components/ui/button";
import { getLinkableDemoOrders } from "@/services/order-linking";
import { RestaurantInformation } from "@/components/restaurant-information";
import { DemoActiveOrders } from "@/components/demo/active-orders";
import { getDemoActiveOrders } from "@/services/customer-orders";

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
        <div className="w-full max-w-4xl mx-auto">
            <ContextStoresProvider contextKey={`DEMO:${settings.contextId}`}>
                <Header checkoutEnabled={false} cartAction={<DemoCartReview />} />

                <RestaurantInformation settings={settings} />

                <p className="text-sm text-muted-foreground">
                    Modo Demo — catálogo e carrinho exclusivos desta sessão.
                </p>

                <section
                    aria-label="Conta do cliente"
                    className="my-4 flex flex-wrap items-center gap-4"
                >
                    <Link href="/demo/pedidos" className="text-sm underline">
                        Meus pedidos
                    </Link>

                    {customer ? (
                        <>
                            <p>Olá, {customer.name ?? "cliente"}.</p>

                            <Link href="/demo/conta" className="text-sm underline">
                                Minha conta
                            </Link>

                            <form action={logoutDemoCustomerAction.bind(null, session.contextId)}>
                                <Button type="submit" variant="outline">
                                    Sair da conta
                                </Button>
                            </form>
                        </>
                    ) : (
                        <>
                            <Link href="/demo/login" className="text-sm underline">
                                Entrar na conta
                            </Link>

                            <Link href="/demo/cadastro" className="text-sm underline">
                                Criar conta
                            </Link>
                        </>
                    )}
                </section>

                {customer && linkableOrders.length > 0 && (
                    <p role="status" className="my-4 rounded-lg border p-4 text-sm">
                        Você tem {linkableOrders.length} pedido(s) ativo(s) feitos sem login nesta
                        sessão.{" "}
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
                    <Link href="/" className="text-sm underline">
                        Voltar para a Loja
                    </Link>

                    <Link href="/demo/admin/produtos" className="text-sm underline">
                        Gerenciar produtos
                    </Link>

                    <Link href="/demo/admin" className="text-sm underline">
                        Painel administrativo
                    </Link>

                    <Link href="/demo/admin/configuracoes" className="text-sm underline">
                        Configurações da Demo
                    </Link>

                    <Link href="/demo/admin/pedidos" className="text-sm underline">
                        Gerenciar pedidos
                    </Link>

                    <RestoreDemoButton contextId={settings.contextId} />
                </div>

                <Suspense fallback={<TabsSkeleton />}>
                    <ProductsTab mode="DEMO" contextId={settings.contextId} />
                </Suspense>
                <Footer />
            </ContextStoresProvider>
        </div>
    );
};

export default Page;
