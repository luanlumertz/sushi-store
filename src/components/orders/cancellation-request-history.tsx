import { formatDateTime } from "@/utils/format-date-time";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cancellationReasonLabels } from "@/data/cancellation-reason-labels";
import type { ReactNode } from "react";
import type { OrderCancellationRequest, Refund } from "@/generated/prisma/client";
import { formatCurrency } from "@/utils/format-currency";
import { CancellationRequestStatusBadge } from "@/components/orders/order-status-badge";
import { RefundStatusBadge } from "@/components/orders/refund-status-badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";

type RefundEntry = Pick<
    Refund,
    "id" | "attemptNumber" | "status" | "amountInCents" | "createdAt" | "updatedAt" | "processedAt"
>;

type CancellationRequestEntry = Pick<
    OrderCancellationRequest,
    "id" | "status" | "createdAt" | "decidedAt" | "reason" | "customerComment" | "decisionComment"
> & {
    refunds: RefundEntry[];
};

type Props = {
    requests: CancellationRequestEntry[];
    refundsTitle?: string;
    renderRefundActions?: (request: CancellationRequestEntry, refund: RefundEntry) => ReactNode;
    className?: string;
    orderPath?: string;
};

export function CancellationRequestHistory({
    requests,
    refundsTitle = "Reembolsos",
    renderRefundActions,
    className,
    orderPath,
}: Props) {
    if (requests.length === 0) {
        return null;
    }

    return (
        <section className={cn("min-w-0 space-y-4", className)}>
            <h2 className="text-lg font-semibold">Solicitações de cancelamento</h2>

            <ol className="space-y-3">
                {requests.map((request) => (
                    <li key={request.id} className="min-w-0 rounded-xl border">
                        <div className="space-y-3 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <CancellationRequestStatusBadge
                                    status={request.status}
                                    className="px-3 py-1.5 text-xs"
                                />
                                {orderPath && (
                                    <Button asChild variant="outline" size="sm" className="h-8">
                                        <Link
                                            href={`${orderPath}/cancelamento?solicitacao=${request.id}`}
                                        >
                                            {request.status === "PENDING"
                                                ? "Ver solicitação"
                                                : "Ver decisão"}
                                            <ChevronRight aria-hidden="true" className="size-3.5" />
                                        </Link>
                                    </Button>
                                )}
                            </div>
                            {request.reason && (
                                <p className="text-sm font-medium">
                                    <span className="font-normal text-muted-foreground">
                                        Motivo:{" "}
                                    </span>
                                    {cancellationReasonLabels[request.reason]}
                                </p>
                            )}
                            {request.customerComment && (
                                <p className="text-sm text-muted-foreground whitespace-pre-wrap wrap-break-word">
                                    {request.customerComment}
                                </p>
                            )}
                            {request.decisionComment && (
                                <div className="space-y-1 rounded-lg bg-muted/60 p-3 text-sm">
                                    <p className="font-medium">Resposta da equipe</p>
                                    <p className="text-muted-foreground whitespace-pre-wrap wrap-break-word">
                                        {request.decisionComment}
                                    </p>
                                </div>
                            )}
                            <dl className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
                                <HistoryDate label="Solicitada em" date={request.createdAt} />
                                {request.decidedAt && (
                                    <HistoryDate label="Decidida em" date={request.decidedAt} />
                                )}
                            </dl>
                        </div>

                        {request.refunds.length > 0 && (
                            <div className="space-y-3 rounded-b-xl border-t bg-muted/45 p-4">
                                <h3 className="text-sm font-semibold">{refundsTitle}</h3>
                                <ol className="space-y-3 divide-y">
                                    {request.refunds.map((refund) => (
                                        <li key={refund.id} className="space-y-3 pb-3 last:pb-0">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <p className="text-sm text-muted-foreground">
                                                        Tentativa {refund.attemptNumber}
                                                    </p>
                                                    <RefundStatusBadge status={refund.status} />
                                                </div>
                                                <p className="text-lg font-semibold tabular-nums">
                                                    {formatCurrency(refund.amountInCents)}
                                                </p>
                                            </div>
                                            <dl className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
                                                <HistoryDate
                                                    label="Criada em"
                                                    date={refund.createdAt}
                                                />
                                                <HistoryDate
                                                    label="Atualizada em"
                                                    date={refund.updatedAt}
                                                />
                                                {refund.processedAt && (
                                                    <HistoryDate
                                                        label="Resultado registrado em"
                                                        date={refund.processedAt}
                                                    />
                                                )}
                                            </dl>

                                            {renderRefundActions?.(request, refund)}
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        )}
                    </li>
                ))}
            </ol>

            <p className="text-xs text-muted-foreground">Horários de Brasília.</p>
        </section>
    );
}

function HistoryDate({ label, date }: { label: string; date: Date }) {
    return (
        <div className="space-y-1">
            <dt className="text-muted-foreground">{label}</dt>
            <dd>
                <time dateTime={date.toISOString()}>{formatDateTime(date)}</time>
            </dd>
        </div>
    );
}
