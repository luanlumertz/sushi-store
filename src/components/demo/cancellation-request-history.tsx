import type { OrderCancellationRequest, Refund } from "@/generated/prisma/client";
import { cancellationRequestStatusLabels, refundStatusLabels } from "@/data/order-status";
import { formatCurrency } from "@/lib/format-currency";
import type { ResumeDemoRefundInput } from "@/schemas/refund";
import { ResumeRefundButton } from "./admin/resume-refund-button";
import { RetryRefundButton } from "@/components/demo/admin/retry-refund-button";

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
    refundRecoveryInput?: Omit<ResumeDemoRefundInput, "refundId">;
};

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
});

export function CancellationRequestHistory({ requests, refundRecoveryInput }: Props) {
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
                                <h3 className="font-medium">Reembolsos de teste</h3>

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

                                            {refundRecoveryInput &&
                                                ["PENDING", "REQUIRES_ACTION"].includes(
                                                    refund.status,
                                                ) && (
                                                    <ResumeRefundButton
                                                        key={`resume:${refund.id}:${refundRecoveryInput.expectedVersion}`}
                                                        input={{
                                                            ...refundRecoveryInput,
                                                            refundId: refund.id,
                                                        }}
                                                    />
                                                )}

                                            {refundRecoveryInput &&
                                                request.status === "APPROVED" &&
                                                refund.id === request.refunds[0]?.id &&
                                                request.refunds.every((attempt) =>
                                                    ["FAILED", "CANCELED"].includes(attempt.status),
                                                ) && (
                                                    <RetryRefundButton
                                                        key={`retry:${refund.id}:${refundRecoveryInput.expectedVersion}`}
                                                        input={{
                                                            ...refundRecoveryInput,
                                                            refundId: refund.id,
                                                        }}
                                                    />
                                                )}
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
