import type { ReactNode } from "react";
import type { ContextType } from "@/generated/prisma/client";
import Link from "next/link";
import { CustomerPhoto } from "@/components/account/customer-photo";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";

export function CustomerAccountEntry({
    type,
    title,
    description,
    formTitle,
    children,
}: {
    type: ContextType;
    title: string;
    description: string;
    formTitle: string;
    children: ReactNode;
}) {
    return (
        <>
            <main className="site-container space-y-6 py-5 md:py-12">
                <header className="space-y-2">
                    <h1 className="page-title">{title}</h1>
                    <p className="text-muted-foreground">{description}</p>
                </header>
                <div className="grid items-start gap-6 md:grid-cols-2">
                    <section className="section-card min-w-0 space-y-4">
                        <h2 className="text-xl font-semibold">{formTitle}</h2>
                        {children}
                    </section>

                    <aside className="section-card min-w-0 space-y-4">
                        <h2 className="text-xl font-semibold">Continue como visitante</h2>
                        <CustomerPhoto />
                        <p className="text-muted-foreground">
                            {type === "DEMO"
                                ? "Você pode fazer um pedido de teste e acompanhar as etapas nesta sessão sem criar uma conta."
                                : "Explore o cardápio da Loja sem criar uma conta."}
                        </p>
                        <Button asChild className="w-full">
                            <Link href={type === "STORE" ? "/" : "/demo"}>
                                Continuar sem entrar
                            </Link>
                        </Button>
                    </aside>
                </div>
            </main>
            <Footer />
        </>
    );
}
