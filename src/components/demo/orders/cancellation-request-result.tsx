import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { cancellationReasonLabels } from "@/data/cancellation-reason-labels";
import type { OrderDetails } from "@/services/orders/order-select";
import { formatCurrency } from "@/utils/format-currency";
import { formatDateTime } from "@/utils/format-date-time";

type Props = { order: OrderDetails; request: OrderDetails["cancellationRequests"][number] };

export function CancellationRequestResult({ order, request }: Props) {
    const orderPath = `/demo/pedidos/${order.id}`;
    const total = formatCurrency(order.totalInCents);
    const rejected = request.status === "REJECTED";
    const approved = request.status === "APPROVED";
    const refund = request.refunds.find((attempt) => attempt.status === "SUCCEEDED");
    const refundCompletedAt = refund && (refund.processedAt ?? refund.updatedAt);
    const firstRefund = request.refunds.at(-1);
    const refundAmount = refund ? formatCurrency(refund.amountInCents) : total;
    const refundFailed =
        request.refunds[0]?.status === "FAILED" || request.refunds[0]?.status === "CANCELED";

    return (
        <div className="grid items-start gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <section className="section-card min-w-0 space-y-4">
                {approved ? (
                    <>
                        <StatusBadge variant={refund ? "success" : "warning"}>
                            {refund ? "Reembolsado" : "Cancelamento aprovado"}
                        </StatusBadge>
                        <h2 className="text-xl font-semibold">
                            {refund ? "Seu reembolso foi concluído" : "Acompanhamento do reembolso"}
                        </h2>
                        <p className="page-title tabular-nums">{refundAmount}</p>
                        <p className="text-sm text-muted-foreground">
                            {refund
                                ? "O reembolso de teste foi devolvido pelo mesmo meio de pagamento."
                                : "O pedido foi cancelado. Acompanhe aqui a confirmação da devolução no cartão de teste."}
                        </p>
                        <ol className="space-y-3">
                            {[
                                { label: "Cancelamento aprovado", time: request.decidedAt },
                                { label: "Reembolso solicitado", time: firstRefund?.createdAt },
                                { label: "Reembolso concluído", time: refundCompletedAt },
                            ].map(({ label, time }, index) => (
                                <li key={label} className="flex items-center gap-3 text-sm">
                                    <span
                                        className={`flex size-9 shrink-0 items-center justify-center rounded-full ${time ? "bg-success text-success-foreground" : "bg-muted text-muted-foreground"}`}
                                        aria-hidden="true"
                                    >
                                        {time ? <Check className="size-4" /> : index + 1}
                                    </span>
                                    <div className="space-y-1">
                                        <p className="font-medium">{label}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {time ? (
                                                <time dateTime={time.toISOString()}>
                                                    {formatDateTime(time)}
                                                </time>
                                            ) : refundFailed ? (
                                                "Devolução ainda não concluída"
                                            ) : (
                                                "Aguardando confirmação"
                                            )}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </>
                ) : (
                    <>
                        <StatusBadge variant={rejected ? "destructive" : "warning"}>
                            {rejected ? "Cancelamento não aprovado" : "Cancelamento em análise"}
                        </StatusBadge>
                        <h2 className="text-xl font-semibold">
                            {rejected ? "Não foi possível cancelar" : "A equipe está analisando"}
                        </h2>
                        {rejected ? (
                            <p className="text-sm text-muted-foreground">
                                Você pode consultar a etapa atual no acompanhamento do pedido.
                            </p>
                        ) : (
                            <>
                                {request.reason && (
                                    <p className="text-sm text-muted-foreground">
                                        Motivo: {cancellationReasonLabels[request.reason]}.
                                    </p>
                                )}
                                {request.customerComment && (
                                    <p className="text-sm text-muted-foreground whitespace-pre-wrap wrap-break-word">
                                        {request.customerComment}
                                    </p>
                                )}
                                <p className="text-sm text-muted-foreground">
                                    A decisão aparecerá no acompanhamento.
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    O pedido só será cancelado após aprovação.
                                </p>
                            </>
                        )}
                    </>
                )}
                {request.decisionComment && (
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap wrap-break-word">
                        Resposta da equipe: {request.decisionComment}
                    </p>
                )}
                {approved ? (
                    <Button asChild variant="outline" className="w-full">
                        <Link href="/demo">Voltar ao cardápio</Link>
                    </Button>
                ) : (
                    <Button asChild className="w-full">
                        <Link href={orderPath}>Acompanhar pedido</Link>
                    </Button>
                )}
            </section>

            <aside className="section-card min-w-0 space-y-4">
                <h2 className="text-xl font-semibold">
                    {approved ? "Resumo" : rejected ? "Pagamento mantido" : "Pagamento"}
                </h2>
                {approved ? (
                    <>
                        <p className="text-sm text-muted-foreground wrap-break-word">
                            {order.items
                                .map((item) => `${item.quantity}× ${item.productName}`)
                                .join(" + ")}{" "}
                            · {formatCurrency(order.subtotalInCents)}
                        </p>
                        <p className="text-sm text-muted-foreground">
                            {order.fulfillmentType === "DELIVERY" ? "Entrega" : "Retirada"} ·{" "}
                            {formatCurrency(order.deliveryFeeInCents)}
                        </p>
                        <p className="text-sm font-medium">
                            {refund ? "Total reembolsado" : "Total do reembolso"} · {refundAmount}
                        </p>
                    </>
                ) : (
                    <>
                        <p className="text-sm font-medium">Total pago · {total}</p>
                        <p className="text-sm text-muted-foreground">
                            Cartão de teste · Confirmado
                        </p>
                        <p className="text-sm text-muted-foreground">
                            Reembolso · {rejected ? "Não aplicável" : "Aguardando decisão"}
                        </p>
                    </>
                )}
            </aside>
        </div>
    );
}
