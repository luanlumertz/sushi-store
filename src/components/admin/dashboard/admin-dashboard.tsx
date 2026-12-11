import Link from "next/link";
import { AdminPageHeading } from "@/components/admin/admin-page-heading";
import { DashboardSummary } from "@/components/admin/dashboard/dashboard-summary";
import { RestoreDemoButton } from "@/components/demo/session/restore-demo-button";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import type { AdminDashboardState } from "@/schemas/admin-dashboard";
import type { StoreSettingsSnapshot } from "@/services/store/store-settings";

type Props = { initialState: AdminDashboardState } & (
    { mode: "DEMO" } | { mode: "STORE"; settings: StoreSettingsSnapshot }
);

const distanceFormatter = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 });

export function AdminDashboard(props: Props) {
    const { mode, initialState } = props;
    const isStore = mode === "STORE";

    const environment = isStore ? (
        <section className="section-card space-y-4">
            <StatusBadge variant={props.settings.isOpen ? "success" : "warning"}>
                {props.settings.isOpen ? "Restaurante aberto" : "Restaurante fechado"}
            </StatusBadge>
            <h2 className="text-lg font-semibold">Restaurante</h2>
            <div className="space-y-1 text-sm text-muted-foreground">
                <p>
                    Entrega até{" "}
                    {distanceFormatter.format(props.settings.delivery.maxDistanceInMeters / 1000)}{" "}
                    km
                </p>
                <p>Compras reais desabilitadas.</p>
            </div>
            <Button asChild className="w-full">
                <Link href="/admin/configuracoes">Configurar restaurante</Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
                <Link href="/">Ver Loja</Link>
            </Button>
        </section>
    ) : (
        <section className="section-card space-y-4">
            <StatusBadge>Dados isolados</StatusBadge>
            <h2 className="text-lg font-semibold">Área segura de testes</h2>
            <p className="text-sm text-muted-foreground">
                Restaurar apaga os pedidos desta sessão e devolve o cardápio e as configurações aos
                valores iniciais.
            </p>
            <div className="grid gap-3">
                <RestoreDemoButton
                    contextId={initialState.contextId}
                    label="Restaurar demonstração"
                />
                <Button asChild variant="outline">
                    <Link href="/demo">Voltar ao cardápio Demo</Link>
                </Button>
            </div>
        </section>
    );

    return (
        <main className="space-y-6 px-5 py-6 sm:p-8">
            <AdminPageHeading
                title={isStore ? "Visão geral" : "Administração de demonstração"}
                description={
                    isStore
                        ? "Acompanhe a operação da Loja."
                        : "Sem credenciais · Operação fictícia desta sessão"
                }
            />
            <DashboardSummary
                key={`${mode}:${initialState.contextId}`}
                mode={mode}
                initialState={initialState}
                environment={environment}
            />
        </main>
    );
}
