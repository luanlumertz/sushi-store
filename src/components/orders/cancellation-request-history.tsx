import type { ReactNode } from "react";
import type { OrderCancellationRequest, Refund } from "@/generated/prisma/client";
import { cancellationRequestStatusLabels, refundStatusLabels } from "@/data/order-status-labels";
import { formatCurrency } from "@/utils/format-currency";

type RefundEntry = Pick<
    Refund,
    "id" | "attemptNumber" | "status" | "amountInCents" | "createdAt" | "updatedAt" | "processedAt"
>;

type CancellationRequestEntry = Pick<
    OrderCancellationRequest,
    "id" | "status" | "createdAt" | "decidedAt"
> & {
    refunds: RefundEntry[];
};

type Props = {
    requests: CancellationRequestEntry[];
    refundsTitle?: string;
    renderRefundActions?: (request: CancellationRequestEntry, refund: RefundEntry) => ReactNode;
};

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
});

export function CancellationRequestHistory({
    requests,
    refundsTitle = "Reembolsos",
    renderRefundActions,
}: Props) {
    if (requests.length === 0) {
        return null;
    }

    return (
        <section className="space-y-3">
            <h2 className="font-semibold">Solicitações de cancelamento</h2>

            <ol className="space-y-3">
                {requests.map((request) => (
                    <li key={request.id} className="space-y-1">
                        <p>{cancellationRequestStatusLabels[request.status]}</p>

                        <p className="text-sm text-muted-foreground">
                            Solicitada em{" "}
                            <time dateTime={request.createdAt.toISOString()}>
                                {dateFormatter.format(request.createdAt)}
                            </time>
                        </p>

                        {request.decidedAt && (
                            <p className="text-sm text-muted-foreground">
                                Decidida em{" "}
                                <time dateTime={request.decidedAt.toISOString()}>
                                    {dateFormatter.format(request.decidedAt)}
                                </time>
                            </p>
                        )}

                        {request.refunds.length > 0 && (
                            <div className="mt-3 space-y-2 border-l pl-4">
                                <h3 className="font-medium">{refundsTitle}</h3>

                                <ol className="space-y-3">
                                    {request.refunds.map((refund) => (
                                        <li key={refund.id} className="space-y-1">
                                            <p>
                                                Tentativa {refund.attemptNumber} —{" "}
                                                {refundStatusLabels[refund.status]}
                                            </p>

                                            <p>{formatCurrency(refund.amountInCents)}</p>

                                            <p className="text-sm text-muted-foreground">
                                                Criada em{" "}
                                                <time dateTime={refund.createdAt.toISOString()}>
                                                    {dateFormatter.format(refund.createdAt)}
                                                </time>
                                            </p>

                                            <p className="text-sm text-muted-foreground">
                                                Atualizada em{" "}
                                                <time dateTime={refund.updatedAt.toISOString()}>
                                                    {dateFormatter.format(refund.updatedAt)}
                                                </time>
                                            </p>

                                            {refund.processedAt && (
                                                <p className="text-sm text-muted-foreground">
                                                    Resultado registrado em{" "}
                                                    <time
                                                        dateTime={refund.processedAt.toISOString()}
                                                    >
                                                        {dateFormatter.format(refund.processedAt)}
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
