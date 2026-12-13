import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AdminPageHeading } from "@/components/admin/admin-page-heading";
import { CancellationDecisionForm } from "@/components/demo/admin/cancellation-decision-form";
import { OrderTrackingRefresh } from "@/components/orders/order-tracking-refresh";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { cancellationReasonLabels } from "@/data/cancellation-reason-labels";
import { orderStatusLabels } from "@/data/order-status-labels";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { getDemoAdminOrderById } from "@/services/orders/admin-order";
import { formatCurrency } from "@/utils/format-currency";

type Props = {
    params: Promise<{ orderId: string }>;
    searchParams: Promise<{ solicitacao?: string | string[]; decisao?: string | string[] }>;
};

export default async function Page({ params, searchParams }: Props) {
    const session = await getCurrentDemoSession();
    if (!session) redirect("/");

    const [{ orderId }, { solicitacao, decisao }] = await Promise.all([params, searchParams]);
    const order = await getDemoAdminOrderById(orderId);
    if (!order) notFound();

    const request = solicitacao
        ? order.cancellationRequests.find((entry) => entry.id === solicitacao)
        : order.cancellationRequests.find((entry) => entry.status === "PENDING");
    if (solicitacao && !request) notFound();
    const detailsPath = `/demo/admin/pedidos/${order.id}#cancelamento`;
    if (request?.status !== "PENDING") redirect(detailsPath);

    const reject = decisao === "recusar";
    const canDecide =
        session.simulationMode === "MANUAL" &&
        order.status === "RECEIVED" &&
        order.paymentStatus === "PAID";
    const total = formatCurrency(order.totalInCents);
    const reviewPath = `/demo/admin/cancelamentos/${order.id}?solicitacao=${request.id}`;

    return (
        <main className="space-y-6 px-5 py-6 sm:p-8">
            <AdminPageHeading
                title={reject ? "Recusar solicitação?" : "Aprovar cancelamento?"}
                description={`Pedido #${order.id.slice(0, 8).toUpperCase()} · ${order.customerName}`}
            />
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(215px,1fr)]">
                <section className="section-card min-w-0 space-y-4">
                    {!reject && <StatusBadge variant="warning">Revisão necessária</StatusBadge>}
                    <h2 className="text-lg font-semibold">
                        {reject ? "Explique sua decisão" : "Cancelar e devolver o pagamento"}
                    </h2>
                    {reject && (
                        <p className="text-sm text-muted-foreground">
                            A justificativa ficará visível para o cliente. O pedido continuará no
                            fluxo normal.
                        </p>
                    )}
                    <div className="space-y-1 text-sm text-muted-foreground wrap-break-word">
                        {request.reason && (
                            <p>Motivo do cliente: {cancellationReasonLabels[request.reason]}.</p>
                        )}
                        {request.customerComment && (
                            <p className="whitespace-pre-wrap">{request.customerComment}</p>
                        )}
                        {!reject && <p>Status do pedido: {orderStatusLabels[order.status]}.</p>}
                    </div>
                    {canDecide ? (
                        <CancellationDecisionForm
                            key={`${request.id}:${order.version}:${reject}`}
                            input={{
                                contextId: order.contextId,
                                orderId: order.id,
                                cancellationRequestId: request.id,
                                expectedVersion: order.version,
                            }}
                            reject={reject}
                            total={total}
                            reviewPath={reviewPath}
                        />
                    ) : (
                        <>
                            <p className="text-sm text-muted-foreground">
                                {session.simulationMode === "AUTOMATIC"
                                    ? "Pause a simulação para decidir o cancelamento manualmente."
                                    : "O status atual do pedido impede a decisão."}
                            </p>
                            <Button asChild variant="outline" className="w-full">
                                <Link href={detailsPath}>Ver pedido</Link>
                            </Button>
                        </>
                    )}
                </section>
                <aside className="section-card space-y-4">
                    {reject ? (
                        <>
                            <StatusBadge>{total} · Pago</StatusBadge>
                            <h2 className="text-lg font-semibold">Pagamento mantido</h2>
                            <p className="text-sm text-muted-foreground">
                                O pagamento permanece confirmado depois da recusa.
                            </p>
                        </>
                    ) : (
                        <>
                            <h2 className="text-lg font-semibold">O que acontece agora</h2>
                            <ol className="list-inside list-decimal space-y-3 text-sm text-muted-foreground">
                                <li>O pedido é marcado como cancelado.</li>
                                <li>O reembolso de teste é solicitado.</li>
                                <li>O cliente vê a decisão no acompanhamento.</li>
                            </ol>
                            <p className="text-xs text-muted-foreground">
                                Em caso de falha no reembolso, o pedido continua cancelado e a
                                devolução pode ser tentada novamente.
                            </p>
                        </>
                    )}
                </aside>
            </div>
            <OrderTrackingRefresh
                endpoint={`/api/demo/admin/pedidos/${order.id}`}
                initialState={{
                    id: order.id,
                    status: order.status,
                    paymentStatus: order.paymentStatus,
                    version: order.version,
                    updatedAt: order.updatedAt.toISOString(),
                }}
            />
        </main>
    );
}
