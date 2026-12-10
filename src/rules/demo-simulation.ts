import type { DemoSimulationMode, Order, OrderStatus } from "@/generated/prisma/client";
import { getNextOrderStatus } from "@/rules/order-transitions";

type DemoOrderSimulationState = Pick<Order, "fulfillmentType" | "status" | "paymentStatus"> & {
    simulationMode: DemoSimulationMode;
    hasPendingCancellationRequest: boolean;
};

export const DEMO_CANCELLATION_APPROVAL_DELAY_MS = 10_000;

const advanceDelayByStatus: Partial<Record<OrderStatus, number>> = {
    RECEIVED: 60_000,
    PREPARING: 40_000,
    OUT_FOR_DELIVERY: 20_000,
    READY_FOR_PICKUP: 20_000,
};

export function getNextDemoOrderAdvanceAt(order: DemoOrderSimulationState, now: Date): Date | null {
    if (
        order.simulationMode !== "AUTOMATIC" ||
        order.hasPendingCancellationRequest ||
        !getNextOrderStatus(order)
    ) {
        return null;
    }

    const delay = advanceDelayByStatus[order.status];

    if (delay === undefined) {
        return null;
    }

    return new Date(now.getTime() + delay);
}
