import Link from "next/link";
import { DashboardSummary } from "@/components/admin/dashboard/dashboard-summary";
import type { AdminDashboardState } from "@/schemas/admin-dashboard";

type Props = { mode: "STORE" | "DEMO"; initialState: AdminDashboardState };

export function AdminDashboard({ mode, initialState }: Props) {
    const isStore = mode === "STORE";
    const basePath = isStore ? "/admin" : "/demo/admin";
    return (
        <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8">
            <header className="space-y-3">
                <h1 className="text-2xl font-semibold">Dashboard da {isStore ? "Loja" : "Demo"}</h1>
                <p className="text-sm text-muted-foreground">
                    Resumo de todos os pedidos {isStore ? "da Loja" : "desta demonstração"}, pelo
                    status atual. Finalizados são pedidos entregues ou retirados.
                </p>
                <p className="text-sm text-muted-foreground">
                    {isStore
                        ? "As compras reais permanecem desabilitadas."
                        : "Os pedidos e os indicadores são fictícios e exclusivos desta sessão."}
                </p>
                <nav aria-label="Atalhos administrativos" className="flex flex-wrap gap-4 text-sm">
                    <Link href={`${basePath}/cancelamentos`} className="underline">
                        Consultar cancelamentos
                    </Link>
                    <Link href={`${basePath}/pedidos`} className="underline">
                        Consultar pedidos
                    </Link>
                    <Link href={`${basePath}/produtos`} className="underline">
                        Gerenciar produtos
                    </Link>
                    <Link href={`${basePath}/configuracoes`} className="underline">
                        Configurações
                    </Link>
                    <Link href={isStore ? "/" : "/demo"} className="underline">
                        {isStore ? "Ver Loja" : "Voltar para a Demo"}
                    </Link>
                </nav>
            </header>

            <DashboardSummary
                key={`${mode}:${initialState.contextId}`}
                mode={mode}
                initialState={initialState}
            />
        </main>
    );
}
