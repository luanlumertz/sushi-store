import type { OrderStatus, PaymentStatus } from "@/generated/prisma/client";

type OrderCancellationState = {
    status: OrderStatus;
    paymentStatus: PaymentStatus;
};

type PaidOrderCancellationState = OrderCancellationState & {
    hasPendingCancellationRequest: boolean;
};

export function canCancelUnpaidOrder(order: OrderCancellationState): boolean {
    return (
        order.status === "AWAITING_PAYMENT" &&
        ["PENDING", "FAILED", "EXPIRED"].includes(order.paymentStatus)
    );
}

export function canRequestPaidOrderCancellation(order: PaidOrderCancellationState): boolean {
    return (
        order.status === "RECEIVED" &&
        order.paymentStatus === "PAID" &&
        !order.hasPendingCancellationRequest
    );
}
