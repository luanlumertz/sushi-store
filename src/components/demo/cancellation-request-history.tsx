import type { OrderCancellationRequest } from "@/generated/prisma/client";
import { cancellationRequestStatusLabels } from "@/data/order-status";

type Props = {
    requests: Pick<OrderCancellationRequest, "id" | "status" | "createdAt" | "decidedAt">[];
};

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
});

export function CancellationRequestHistory({ requests }: Props) {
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
                    </li>
                ))}
            </ol>

            <p className="text-xs text-muted-foreground">Horários de Brasília.</p>
        </section>
    );
}
