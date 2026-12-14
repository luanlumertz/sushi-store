import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { DemoProfileForm } from "@/components/demo/account/profile-form";
import { CustomerAddressBook } from "@/components/demo/account/customer-address-book";
import { logoutDemoCustomerAction } from "@/app/actions/demo/auth";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { getDemoCustomerAddresses } from "@/services/customers/customer-address";

export default async function Page() {
    const demoSession = await getCurrentDemoSession();

    if (!demoSession) {
        redirect("/");
    }

    const customerSession = await auth();

    if (
        !customerSession ||
        customerSession.user.contextId !== demoSession.contextId ||
        customerSession.user.role !== "CUSTOMER"
    ) {
        redirect("/demo/login");
    }

    const customer = customerSession.user;
    const addresses = await getDemoCustomerAddresses({
        contextId: demoSession.contextId,
        userId: customer.id,
    });

    return (
        <>
            <main className="site-container space-y-6 py-5 md:py-12">
                <header className="space-y-2">
                    <h1 className="page-title">Minha conta</h1>
                    <p className="text-muted-foreground">Gerencie seus dados nesta demonstração.</p>
                </header>
                <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
                    <div className="min-w-0 space-y-5">
                        <section className="section-card space-y-4">
                            <h2 className="text-xl font-semibold">Dados pessoais</h2>
                            <DemoProfileForm
                                key={customer.id}
                                contextId={demoSession.contextId}
                                userId={customer.id}
                                name={customer.name ?? ""}
                                email={customer.email ?? ""}
                            />
                        </section>
                        <section className="section-card space-y-4">
                            <h2 className="text-xl font-semibold">Sessão da conta</h2>
                            <form
                                action={logoutDemoCustomerAction.bind(null, demoSession.contextId)}
                            >
                                <Button type="submit" variant="destructive" className="w-full">
                                    Sair da conta
                                </Button>
                            </form>
                        </section>
                    </div>
                    <aside className="min-w-0 space-y-5">
                        <CustomerAddressBook
                            contextId={demoSession.contextId}
                            userId={customer.id}
                            addresses={addresses}
                        />
                        <section className="section-card space-y-4">
                            <h2 className="text-xl font-semibold">Seus pedidos</h2>
                            <p className="text-muted-foreground">
                                Veja o histórico e acompanhe os pedidos em andamento.
                            </p>
                            <Button asChild className="w-full">
                                <Link href="/demo/pedidos">Ver histórico</Link>
                            </Button>
                        </section>
                    </aside>
                </div>
            </main>
            <Footer />
        </>
    );
}
