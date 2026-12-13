import type { ComponentProps } from "react";
import { StatusBadge } from "@/components/ui/status-badge";
import {
    cancellationRequestStatusLabels,
    getOrderPaymentStatusLabel,
    orderStatusLabels,
} from "@/data/order-status-labels";
import type {
    CancellationRequestStatus,
    OrderStatus,
    PaymentStatus,
} from "@/generated/prisma/client";

type Variant = NonNullable<ComponentProps<typeof StatusBadge>["variant"]>;

const statusVariants: Record<OrderStatus, Variant> = {
    AWAITING_PAYMENT: "warning",
    RECEIVED: "info",
    PREPARING: "info",
    OUT_FOR_DELIVERY: "info",
    DELIVERED: "success",
    READY_FOR_PICKUP: "success",
    PICKED_UP: "success",
    CANCELLED: "destructive",
};

const paymentVariants: Record<PaymentStatus, Variant> = {
    PENDING: "warning",
    PAID: "success",
    FAILED: "destructive",
    EXPIRED: "warning",
    REFUND_PENDING: "warning",
    REFUNDED: "success",
};

const cancellationVariants: Record<CancellationRequestStatus, Variant> = {
    PENDING: "warning",
    APPROVED: "success",
    REJECTED: "destructive",
};

export function CancellationRequestStatusBadge({
    status,
    className,
}: {
    status: CancellationRequestStatus;
    className?: string;
}) {
    return (
        <StatusBadge variant={cancellationVariants[status]} className={className}>
            {status === "PENDING" ? "Aguardando" : cancellationRequestStatusLabels[status]}
        </StatusBadge>
    );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
    return <StatusBadge variant={statusVariants[status]}>{orderStatusLabels[status]}</StatusBadge>;
}

export function OrderPaymentBadge({
    order,
}: {
    order: { status: OrderStatus; paymentStatus: PaymentStatus };
}) {
    const variant =
        order.status === "CANCELLED" && order.paymentStatus === "PENDING"
            ? "info"
            : paymentVariants[order.paymentStatus];

    return <StatusBadge variant={variant}>{getOrderPaymentStatusLabel(order)}</StatusBadge>;
}
