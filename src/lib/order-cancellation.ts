import type { OrderStatus, PaymentStatus } from "@/generated/prisma/client";

type OrderCancellationState = {
    status: OrderStatus;
    paymentStatus: PaymentStatus;
};

export function canCancelUnpaidOrder(order: OrderCancellationState): boolean {
    return (
        order.status === "AWAITING_PAYMENT" &&
        ["PENDING", "FAILED", "EXPIRED"].includes(order.paymentStatus)
    );
}
