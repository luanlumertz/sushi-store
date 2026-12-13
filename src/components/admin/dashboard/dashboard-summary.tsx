"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { AdminOrderRows } from "@/components/admin/orders/order-rows";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { orderStatusLabels } from "@/data/order-status-labels";
import { adminDashboardStateSchema, type AdminDashboardState } from "@/schemas/admin-dashboard";
import { cn } from "@/utils/cn";
import { formatCurrency } from "@/utils/format-currency";
import { formatDateTime } from "@/utils/format-date-time";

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
    const orderMetrics = [
        {
            label: "Total de pedidos",
            value: state.totalOrders,
            href: ordersPath,
        },
        {
            label: "Recebidos",
            value: state.receivedOrders,
            href: `${ordersPath}?status=RECEIVED`,
        },
        {
            label: "Em preparo",
            value: state.preparingOrders,
            href: `${ordersPath}?status=PREPARING`,
        },
    ];
    const stages = [
        ...orderMetrics.slice(1),
        { label: "Finalizados", value: state.completedOrders },
    ];
    const totalDisplayedOrders = stages.reduce((total, stage) => total + stage.value, 0);
    const pending = state.pendingCancellationRequests;
    const remainingCancellations = pending - state.recentPendingCancellations.length;
    const metrics = [
        ...orderMetrics.map(({ value, ...metric }) => ({
            ...metric,
            value: value.toLocaleString("pt-BR"),
        })),
        {
            label: "Vendas pagas",
            value: formatCurrency(state.paidSalesInCents),
            href: null,
        },
    ];

    return (
        <section aria-label="Resumo dos pedidos" className="space-y-5">
            <p role="status" className="text-xs text-muted-foreground">
                {error
                    ? "Não foi possível atualizar os indicadores agora. Os dados podem estar desatualizados."
                    : "Os indicadores são atualizados a cada 15 segundos. Horários de Brasília."}
            </p>

            <dl className="grid gap-3 min-[380px]:grid-cols-2 sm:grid-cols-4">
                {metrics.map((metric) => (
                    <div
                        key={metric.label}
                        className={cn(
                            "relative flex min-h-24 min-w-0 flex-col rounded-xl border bg-card p-3 sm:min-h-26 sm:p-4",
                            metric.href &&
                                "hover:border-ring/40 has-focus-visible:ring-2 has-focus-visible:ring-ring motion-safe:transition-[scale,border-color] motion-safe:hover:scale-[1.02]",
                        )}
                    >
                        <dt className="text-sm text-muted-foreground">
                            {metric.href ? (
                                <Link
                                    href={metric.href}
                                    className="after:absolute after:inset-0 focus-visible:outline-none"
                                >
                                    {metric.label}
                                </Link>
                            ) : (
                                metric.label
                            )}
                        </dt>
                        <dd className="flex flex-1 items-center text-xl font-semibold tabular-nums sm:text-2xl">
                            <span className="wrap-anywhere min-w-0">{metric.value}</span>
                        </dd>
                    </div>
                ))}
            </dl>

            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(215px,1fr)]">
                <div className="min-w-0 space-y-5">
                    <section className="section-card space-y-4">
                        <h2 className="text-lg font-semibold">Pedidos por etapa</h2>
                        <ul className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 gap-y-3 rounded-lg bg-muted/55 p-3 sm:gap-x-4 sm:p-4">
                            {stages.map((stage) => (
                                <li
                                    key={stage.label}
                                    className="col-span-full grid grid-cols-subgrid items-center"
                                >
                                    <span className="text-xs text-muted-foreground">
                                        {stage.label}
                                    </span>
                                    <div aria-hidden="true" className="h-2 rounded-full bg-border">
                                        <div
                                            className="h-full rounded-full bg-primary/90"
                                            style={{
                                                width: `${(stage.value / (totalDisplayedOrders || 1)) * 100}%`,
                                            }}
                                        />
                                    </div>
                                    <span className="text-right text-sm font-medium tabular-nums">
                                        {stage.value.toLocaleString("pt-BR")}
                                    </span>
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
                        {state.recentPendingCancellations.length > 0 && (
                            <ul aria-label="Solicitações pendentes recentes" className="space-y-3">
                                {state.recentPendingCancellations.map(
                                    ({ id, order, createdAt }) => (
                                        <li key={id}>
                                            <Link
                                                href={`${ordersPath}/${order.id}#cancelamento`}
                                                className="block rounded-md text-sm hover:underline underline-offset-4"
                                            >
                                                <p className="wrap-break-word font-medium">
                                                    #{order.id.slice(0, 8).toUpperCase()} ·{" "}
                                                    {order.customerName}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {formatCurrency(order.totalInCents)} ·{" "}
                                                    {orderStatusLabels[order.status]}
                                                </p>
                                                <time
                                                    dateTime={createdAt}
                                                    className="text-xs text-muted-foreground"
                                                >
                                                    {formatDateTime(new Date(createdAt))}
                                                </time>
                                            </Link>
                                        </li>
                                    ),
                                )}
                            </ul>
                        )}
                        {remainingCancellations > 0 && (
                            <p className="text-xs text-muted-foreground">
                                +{remainingCancellations}{" "}
                                {remainingCancellations === 1 ? "solicitação" : "solicitações"}
                            </p>
                        )}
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
