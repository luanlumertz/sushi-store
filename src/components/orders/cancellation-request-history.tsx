import { formatDateTime } from "@/utils/format-date-time";
import Link from "next/link";
import { cancellationReasonLabels } from "@/data/cancellation-reason-labels";
import type { ReactNode } from "react";
import type { OrderCancellationRequest, Refund } from "@/generated/prisma/client";
import { cancellationRequestStatusLabels, refundStatusLabels } from "@/data/order-status-labels";
import { formatCurrency } from "@/utils/format-currency";
import { RefundStatusBadge } from "@/components/orders/refund-status-badge";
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
    showRefundBadges?: boolean;
    orderPath?: string;
};

export function CancellationRequestHistory({
    requests,
    refundsTitle = "Reembolsos",
    renderRefundActions,
    className,
    showRefundBadges = false,
    orderPath,
}: Props) {
    if (requests.length === 0) {
        return null;
    }

    return (
        <section className={cn("space-y-3", className)}>
            <h2 className="font-semibold">Solicitações de cancelamento</h2>

            <ol className="space-y-3">
                {requests.map((request) => (
                    <li key={request.id} className="space-y-1">
                        <p>{cancellationRequestStatusLabels[request.status]}</p>
                        {request.reason && (
                            <p className="text-sm text-muted-foreground">
                                Motivo: {cancellationReasonLabels[request.reason]}
                            </p>
                        )}
                        {request.customerComment && (
                            <p className="text-sm text-muted-foreground whitespace-pre-wrap wrap-break-word">
                                {request.customerComment}
                            </p>
                        )}
                        {request.decisionComment && (
                            <p className="text-sm text-muted-foreground whitespace-pre-wrap wrap-break-word">
                                Resposta da equipe: {request.decisionComment}
                            </p>
                        )}
                        {orderPath && (
                            <Link
                                href={`${orderPath}/cancelamento?solicitacao=${request.id}`}
                                className="inline-block text-sm underline underline-offset-4"
                            >
                                {request.status === "PENDING" ? "Ver solicitação" : "Ver decisão"}
                            </Link>
                        )}

                        <p className="text-sm text-muted-foreground">
                            Solicitada em{" "}
                            <time dateTime={request.createdAt.toISOString()}>
                                {formatDateTime(request.createdAt)}
                            </time>
                        </p>

                        {request.decidedAt && (
                            <p className="text-sm text-muted-foreground">
                                Decidida em{" "}
                                <time dateTime={request.decidedAt.toISOString()}>
                                    {formatDateTime(request.decidedAt)}
                                </time>
                            </p>
                        )}

                        {request.refunds.length > 0 && (
                            <div className="mt-3 space-y-2 border-l pl-4">
                                <h3 className="font-medium">{refundsTitle}</h3>

                                <ol className="space-y-3">
                                    {request.refunds.map((refund) => (
                                        <li key={refund.id} className="space-y-1">
                                            {showRefundBadges ? (
                                                <>
                                                    <p className="text-sm font-medium">
                                                        Tentativa {refund.attemptNumber}
                                                    </p>
                                                    <RefundStatusBadge status={refund.status} />
                                                </>
                                            ) : (
                                                <p>
                                                    Tentativa {refund.attemptNumber} —{" "}
                                                    {refundStatusLabels[refund.status]}
                                                </p>
                                            )}

                                            <p>{formatCurrency(refund.amountInCents)}</p>

                                            <p className="text-sm text-muted-foreground">
                                                Criada em{" "}
                                                <time dateTime={refund.createdAt.toISOString()}>
                                                    {formatDateTime(refund.createdAt)}
                                                </time>
                                            </p>

                                            <p className="text-sm text-muted-foreground">
                                                Atualizada em{" "}
                                                <time dateTime={refund.updatedAt.toISOString()}>
                                                    {formatDateTime(refund.updatedAt)}
                                                </time>
                                            </p>

                                            {refund.processedAt && (
                                                <p className="text-sm text-muted-foreground">
                                                    Resultado registrado em{" "}
                                                    <time
                                                        dateTime={refund.processedAt.toISOString()}
                                                    >
                                                        {formatDateTime(refund.processedAt)}
                                                    </time>
                                                </p>
                                            )}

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
