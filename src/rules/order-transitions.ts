import type { FulfillmentType, OrderStatus, PaymentStatus } from "@/generated/prisma/client";

type OrderTransitionState = {
    fulfillmentType: FulfillmentType;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
};

const transitions: Record<FulfillmentType, Partial<Record<OrderStatus, OrderStatus>>> = {
    DELIVERY: {
        RECEIVED: "PREPARING",
        PREPARING: "OUT_FOR_DELIVERY",
        OUT_FOR_DELIVERY: "DELIVERED",
    },
    PICKUP: {
        RECEIVED: "PREPARING",
        PREPARING: "READY_FOR_PICKUP",
        READY_FOR_PICKUP: "PICKED_UP",
    },
};

export function getNextOrderStatus(order: OrderTransitionState): OrderStatus | null {
    if (order.paymentStatus !== "PAID") {
        return null;
    }

    return transitions[order.fulfillmentType][order.status] ?? null;
}
