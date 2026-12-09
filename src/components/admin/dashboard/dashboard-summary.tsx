"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { adminDashboardStateSchema, type AdminDashboardState } from "@/schemas/admin-dashboard";

type Props = { mode: "STORE" | "DEMO"; initialState: AdminDashboardState };

async function fetchDashboard(url: string): Promise<AdminDashboardState | null> {
    const response = await fetch(url, { cache: "no-store", credentials: "same-origin" });
    if ([401, 403, 404].includes(response.status)) return null;
    if (!response.ok) throw new Error("Não foi possível consultar os indicadores.");
    return adminDashboardStateSchema.parse(await response.json());
}

export function DashboardSummary({ mode, initialState }: Props) {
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
            links: [{ label: "Ver todos os pedidos", href: ordersPath }],
        },
        {
            label: "Pedidos recebidos",
            value: state.receivedOrders,
            links: [{ label: "Ver recebidos", href: `${ordersPath}?status=RECEIVED` }],
        },
        {
            label: "Pedidos em preparo",
            value: state.preparingOrders,
            links: [{ label: "Ver em preparo", href: `${ordersPath}?status=PREPARING` }],
        },
        {
            label: "Pedidos finalizados",
            value: state.completedOrders,
            links: [
                { label: "Ver entregues", href: `${ordersPath}?status=DELIVERED` },
                { label: "Ver retirados", href: `${ordersPath}?status=PICKED_UP` },
            ],
        },
        {
            label: "Cancelamentos pendentes",
            value: state.pendingCancellationRequests,
            links: [
                {
                    label: "Ver cancelamentos pendentes",
                    href: `${basePath}/cancelamentos?status=PENDING`,
                },
            ],
        },
    ];

    return (
        <section aria-label="Resumo dos pedidos" className="space-y-4">
            <p role="status" className="text-sm text-muted-foreground">
                {error
                    ? "Não foi possível atualizar os indicadores agora. Os dados exibidos podem estar desatualizados."
                    : "Os indicadores são atualizados periodicamente, a cada 15 segundos."}
            </p>

            {state.totalOrders === 0 && (
                <p className="rounded-lg border p-4 text-sm text-muted-foreground">
                    {mode === "STORE"
                        ? "Nenhum pedido encontrado na Loja."
                        : "Nenhum pedido nesta demonstração. Crie um pedido na Demo para acompanhar os indicadores."}
                </p>
            )}

            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {metrics.map((metric) => (
                    <div key={metric.label} className="space-y-2 rounded-lg border p-4">
                        <dt className="font-medium">{metric.label}</dt>
                        <dd className="space-y-3">
                            <p className="text-2xl font-semibold tabular-nums">
                                {metric.value.toLocaleString("pt-BR")}
                            </p>
                            <div className="flex flex-wrap gap-3 text-sm">
                                {metric.links.map((link) => (
                                    <Link key={link.href} href={link.href} className="underline">
                                        {link.label}
                                    </Link>
                                ))}
                            </div>
                        </dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}
