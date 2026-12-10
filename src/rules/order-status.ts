import type { OrderStatus } from "@/generated/prisma/client";

export const activeOrderStatuses = [
    "AWAITING_PAYMENT",
    "RECEIVED",
    "PREPARING",
    "OUT_FOR_DELIVERY",
    "READY_FOR_PICKUP",
] as const satisfies readonly OrderStatus[];
