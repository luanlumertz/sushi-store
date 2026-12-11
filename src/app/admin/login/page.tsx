import Link from "next/link";
import { redirect } from "next/navigation";
import { StoreAdminLoginForm } from "@/components/admin/store-admin-login-form";
import { AdminPageHeading } from "@/components/admin/admin-page-heading";
import { OpenDemoAdminButton } from "@/components/admin/open-demo-admin-button";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { getCurrentStoreAdmin } from "@/lib/auth/store-admin-session";

export default async function StoreAdminLoginPage() {
    const admin = await getCurrentStoreAdmin();
    if (admin) redirect("/admin");

    return (
        <main className="mx-auto w-full max-w-[1200px] space-y-6 px-5 py-6 sm:px-8 sm:py-8">
            <AdminPageHeading title="Acesso da equipe" description="Loja · Área protegida" />
            <div className="grid items-start gap-5 md:grid-cols-2">
                <section className="section-card space-y-4">
                    <h2 className="text-lg font-semibold">Entrar na administração</h2>
                    <StoreAdminLoginForm />
                </section>
                <section className="section-card space-y-4">
                    <StatusBadge>Demonstração sem credenciais</StatusBadge>
                    <h2 className="text-lg font-semibold">Quer apenas experimentar?</h2>
                    <p className="text-sm text-muted-foreground">
                        Na Demo, você gerencia dados fictícios isolados. As alterações afetam apenas
                        sua sessão de demonstração.
                    </p>
                    <div className="grid gap-3">
                        <OpenDemoAdminButton />
                        <Button asChild variant="outline">
                            <Link href="/">Voltar à Loja</Link>
                        </Button>
                    </div>
                </section>
            </div>
        </main>
    );
}
