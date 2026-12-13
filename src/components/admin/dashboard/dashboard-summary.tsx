"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { AdminOrderRows } from "@/components/admin/orders/order-rows";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { adminDashboardStateSchema, type AdminDashboardState } from "@/schemas/admin-dashboard";
import { formatCurrency } from "@/utils/format-currency";

type Props = { mode: "STORE" | "DEMO"; initialState: AdminDashboardState; environment: ReactNode };

async function fetchDashboard(url: string): Promise<AdminDashboardState | null> {
    const response = await fetch(url, { cache: "no-store", credentials: "same-origin" });
    if ([401, 403, 404].includes(response.status)) return null;
    if (!response.ok) throw new Error("Não foi possível consultar os indicadores.");
    return adminDashboardStateSchema.parse(await response.json());
}

export function DashboardSummary({ mode, initialState, environment }: Props) {
    const router = useRouter();
    const basePath = mode === "STORE" ? "/admin" : "/demo/admin";
    const endpoint = mode === "STORE" ? "/api/admin/dashboard" : "/api/demo/admin/dashboard";
    const { data, error } = useSWR<AdminDashboardState | null, Error>(
        [endpoint, initialState.contextId],
        ([url]: [string, string]) => fetchDashboard(url),
        {
            fallbackData: initialState,
            refreshInterval: (state) => (state === null ? 0 : 15_000),
            errorRetryCount: 3,
        },
    );

    const accessChanged =
        data === null || (data !== undefined && data.contextId !== initialState.contextId);
    useEffect(() => {
        if (accessChanged) router.refresh();
    }, [accessChanged, router]);

    if (accessChanged) return <p role="status">Atualizando o acesso ao painel...</p>;

    const state = data ?? initialState;
    const ordersPath = `${basePath}/pedidos`;
    const metrics = [
        {
            label: "Total de pedidos",
            value: state.totalOrders,
            links: [{ label: "Ver todos", href: ordersPath }],
        },
        {
            label: "Recebidos",
            value: state.receivedOrders,
            links: [{ label: "Ver recebidos", href: `${ordersPath}?status=RECEIVED` }],
        },
        {
            label: "Em preparo",
            value: state.preparingOrders,
            links: [{ label: "Ver em preparo", href: `${ordersPath}?status=PREPARING` }],
        },
    ];
    const stages = [...metrics.slice(1), { label: "Finalizados", value: state.completedOrders }];
    const maxCount = Math.max(1, ...stages.map((stage) => stage.value));
    const pending = state.pendingCancellationRequests;

    return (
        <section aria-label="Resumo dos pedidos" className="space-y-5">
            <p role="status" className="text-xs text-muted-foreground">
                {error
                    ? "Não foi possível atualizar os indicadores agora. Os dados podem estar desatualizados."
                    : "Os indicadores são atualizados a cada 15 segundos. Horários de Brasília."}
            </p>

            <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {metrics.map((metric) => (
                    <div
                        key={metric.label}
                        className="min-w-0 rounded-xl border bg-card p-3 sm:p-4"
                    >
                        <dt className="text-sm text-muted-foreground">{metric.label}</dt>
                        <dd className="space-y-2">
                            <p className="text-xl font-semibold tabular-nums sm:text-2xl">
                                {metric.value.toLocaleString("pt-BR")}
                            </p>
                            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                                {metric.links.map((link) => (
                                    <Link
                                        key={link.href}
                                        href={link.href}
                                        className="underline underline-offset-4"
                                    >
                                        {link.label}
                                    </Link>
                                ))}
                            </div>
                        </dd>
                    </div>
                ))}
                <div className="min-w-0 rounded-xl border bg-card p-3 sm:p-4">
                    <dt className="text-sm text-muted-foreground">Vendas pagas</dt>
                    <dd className="wrap-anywhere text-xl font-semibold tabular-nums sm:text-2xl">
                        {formatCurrency(state.paidSalesInCents)}
                    </dd>
                </div>
            </dl>

            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(215px,1fr)]">
                <div className="min-w-0 space-y-5">
                    <section className="section-card space-y-4">
                        <h2 className="text-lg font-semibold">Pedidos por etapa</h2>
                        <ul className="grid grid-cols-3 gap-2 rounded-lg bg-muted/55 p-3 sm:gap-4">
                            {stages.map((stage) => (
                                <li key={stage.label} className="min-w-0 space-y-2">
                                    <div aria-hidden="true" className="flex h-24 items-end">
                                        <div
                                            className="w-full rounded bg-primary/90"
                                            style={{ height: `${(stage.value / maxCount) * 100}%` }}
                                        />
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        {stage.label}{" "}
                                        <span className="block font-medium text-foreground">
                                            {stage.value.toLocaleString("pt-BR")}
                                        </span>
                                    </p>
                                </li>
                            ))}
                        </ul>
                        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
                            <Link
                                href={`${ordersPath}?status=DELIVERED`}
                                className="underline underline-offset-4"
                            >
                                Ver entregues
                            </Link>
                            <Link
                                href={`${ordersPath}?status=PICKED_UP`}
                                className="underline underline-offset-4"
                            >
                                Ver retirados
                            </Link>
                        </div>
                    </section>
                    <section className="section-card space-y-4">
                        <h2 className="text-lg font-semibold">
                            {mode === "STORE" ? "Pedidos recentes" : "Pedidos desta sessão"}
                        </h2>
                        {state.recentOrders.length === 0 ? (
                            <p className="rounded-lg bg-muted/55 p-4 text-sm text-muted-foreground">
                                {mode === "STORE"
                                    ? "Nenhum pedido encontrado na Loja."
                                    : "Crie um pedido na Demo para acompanhar os indicadores."}
                            </p>
                        ) : (
                            <AdminOrderRows orders={state.recentOrders} basePath={ordersPath} />
                        )}
                        <Button asChild className="w-full">
                            <Link href={ordersPath}>Ver todos os pedidos</Link>
                        </Button>
                    </section>
                </div>
                <aside className="min-w-0 space-y-5">
                    <section className="section-card space-y-4">
                        <h2 className="text-lg font-semibold">Atenção à operação</h2>
                        <StatusBadge variant={pending > 0 ? "warning" : "info"}>
                            {pending === 1
                                ? "1 solicitação pendente"
                                : `${pending} solicitações pendentes`}
                        </StatusBadge>
                        <Button
                            asChild
                            variant={pending > 0 ? "default" : "outline"}
                            className="w-full"
                        >
                            <Link href={`${basePath}/cancelamentos?status=PENDING`}>
                                Ver solicitações
                            </Link>
                        </Button>
                    </section>
                    {environment}
                </aside>
            </div>
        </section>
    );
}
