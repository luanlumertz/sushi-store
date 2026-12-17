import Link from "next/link";
import { redirect } from "next/navigation";
import type { ContextType } from "@/generated/prisma/client";
import { getCurrentCustomer } from "@/lib/auth/customer-session";
import { prisma } from "@/lib/prisma";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { CustomerProfileForm } from "@/components/account/profile-form";
import { CustomerAddressBook } from "@/components/account/customer-address-book";
import { CustomerSecurity } from "@/components/account/customer-security";
import { DeleteCustomerAccount } from "@/components/account/delete-customer-account";
import { logoutCustomerAction } from "@/app/actions/customer-auth";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { getCustomerAddresses } from "@/services/customers/customer-address";

export async function CustomerAccountPage({ type }: { type: ContextType }) {
    const isDemo = type === "DEMO";
    if (isDemo && !(await getCurrentDemoSession())) redirect("/");

    const account = await getCurrentCustomer(type);
    if (!account) redirect(isDemo ? "/demo/login" : "/login");

    const customer = account.user;
    const contextId = account.context.contextId;
    const [addresses, security] = await Promise.all([
        getCustomerAddresses(type, { contextId, userId: customer.id }),
        prisma.user.findUnique({
            where: { id_contextId: { id: customer.id, contextId }, role: "CUSTOMER" },
            select: { loginVerificationEnabled: true },
        }),
    ]);
    if (!security) redirect(isDemo ? "/demo/login" : "/login");

    return (
        <>
            <main className="site-container space-y-6 py-5 md:py-12">
                <header className="space-y-2">
                    <h1 className="page-title">Minha conta</h1>
                    <p className="text-muted-foreground">
                        {isDemo
                            ? "Gerencie seus dados nesta demonstração."
                            : "Gerencie seus dados e endereços na Loja."}
                    </p>
                </header>
                <div className="grid items-start gap-5 lg:grid-cols-[2fr_1fr] lg:grid-rows-[auto_auto_1fr] lg:gap-x-6">
                    <section className="section-card min-w-0 space-y-4 lg:col-start-1 lg:row-start-1">
                        <h2 className="text-xl font-semibold">Dados pessoais</h2>
                        <CustomerProfileForm
                            type={type}
                            key={customer.id}
                            contextId={contextId}
                            userId={customer.id}
                            name={customer.name ?? ""}
                            email={customer.email ?? ""}
                        />
                    </section>
                    <aside className="min-w-0 space-y-5 lg:col-start-2 lg:row-span-3 lg:row-start-1">
                        <CustomerAddressBook
                            key={customer.id}
                            type={type}
                            contextId={contextId}
                            userId={customer.id}
                            addresses={addresses}
                        />
                        <section className="section-card space-y-4">
                            <h2 className="text-xl font-semibold">Seus pedidos</h2>
                            <p className="text-muted-foreground">
                                Veja o histórico e acompanhe os pedidos em andamento.
                            </p>
                            <Button asChild className="w-full">
                                <Link href={isDemo ? "/demo/pedidos" : "/pedidos"}>
                                    Ver histórico
                                </Link>
                            </Button>
                        </section>
                    </aside>
                    <CustomerSecurity
                        key={customer.id}
                        type={type}
                        contextId={contextId}
                        userId={customer.id}
                        loginVerificationEnabled={security.loginVerificationEnabled}
                    />
                    <section className="section-card min-w-0 space-y-4 lg:col-start-1 lg:row-start-3">
                        <h2 className="text-xl font-semibold">Gerenciar conta</h2>
                        <form action={logoutCustomerAction.bind(null, type, contextId)}>
                            <Button type="submit" variant="outline" className="w-full">
                                Sair da conta
                            </Button>
                        </form>
                        <DeleteCustomerAccount
                            key={customer.id}
                            type={type}
                            contextId={contextId}
                            userId={customer.id}
                        />
                    </section>
                </div>
            </main>
            <Footer />
        </>
    );
}
