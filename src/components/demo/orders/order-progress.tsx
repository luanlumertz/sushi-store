import { Check, X } from "lucide-react";
import { orderStatusLabels } from "@/data/order-status-labels";
import { getNextOrderStatus } from "@/rules/order-transitions";
import type { OrderDetails } from "@/services/orders/order-select";
import type { OrderStatus } from "@/generated/prisma/client";
import { cn } from "@/utils/cn";
import { formatDateTime } from "@/utils/format-date-time";

type Step = { key: string; status: OrderStatus; date: Date | null };

export function OrderProgress({ order }: { order: OrderDetails }) {
    const paymentConfirmed = ["PAID", "REFUND_PENDING", "REFUNDED"].includes(order.paymentStatus);
    const paymentConfirmedAt = order.statusHistory.find(
        (entry) => entry.fromStatus === "AWAITING_PAYMENT" && entry.toStatus === "RECEIVED",
    )?.createdAt;
    const steps = order.statusHistory
        .filter((entry) => entry.fromStatus !== entry.toStatus)
        .map<Step>((entry) => ({
            key: `history:${entry.orderVersion}`,
            status: entry.toStatus,
            date: entry.createdAt,
        }));

    if (steps.at(-1)?.status !== order.status) {
        steps.push({ key: `current:${order.status}`, status: order.status, date: null });
    }
    const currentIndex = steps.length - 1;

    let nextStatus = getNextOrderStatus(order);
    while (nextStatus) {
        steps.push({ key: `next:${nextStatus}`, status: nextStatus, date: null });
        nextStatus = getNextOrderStatus({ ...order, status: nextStatus });
    }

    return (
        <section className="space-y-4" aria-labelledby="order-progress-title">
            <h2 id="order-progress-title" className="text-xl font-semibold">
                Etapas do pedido
            </h2>
            <ol className="space-y-4">
                {steps.map((step, index) => {
                    const current = index === currentIndex;
                    const cancelled = step.status === "CANCELLED";
                    const paymentStep = step.status === "AWAITING_PAYMENT";
                    const completed = paymentStep
                        ? paymentConfirmed
                        : index < currentIndex ||
                          (current && (step.status === "DELIVERED" || step.status === "PICKED_UP"));
                    const label =
                        paymentStep && completed
                            ? "Pagamento confirmado"
                            : orderStatusLabels[step.status];
                    const date = paymentStep && completed ? paymentConfirmedAt : step.date;
                    return (
                        <li
                            key={step.key}
                            aria-current={current ? "step" : undefined}
                            className="flex items-start gap-3"
                        >
                            <span
                                aria-hidden="true"
                                className={cn(
                                    "grid size-9 shrink-0 place-items-center rounded-full bg-muted font-medium",
                                    current && !completed && "bg-info text-info-foreground",
                                    completed && "bg-success text-success-foreground",
                                    cancelled && "bg-destructive-surface text-destructive",
                                )}
                            >
                                {cancelled ? (
                                    <X className="size-4" />
                                ) : completed ? (
                                    <Check className="size-4" />
                                ) : (
                                    index + 1
                                )}
                            </span>
                            <div className="min-w-0 space-y-1">
                                <p className="font-medium">{label}</p>
                                {date ? (
                                    <time
                                        dateTime={date.toISOString()}
                                        className="text-xs text-muted-foreground"
                                    >
                                        {formatDateTime(date)}
                                    </time>
                                ) : (
                                    !current &&
                                    !completed && (
                                        <p className="text-xs text-muted-foreground">
                                            Aguardando etapa
                                        </p>
                                    )
                                )}
                            </div>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}
