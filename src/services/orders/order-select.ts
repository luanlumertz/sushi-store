import "server-only";

import type { Prisma } from "@/generated/prisma/client";

export const adminOrderSummarySelect = {
    id: true,
    customerName: true,
    fulfillmentType: true,
    status: true,
    paymentStatus: true,
    totalInCents: true,
    createdAt: true,
} satisfies Prisma.OrderSelect;

export const orderDetailsSelect = {
    id: true,
    contextId: true,
    customerName: true,
    restaurantName: true,
    fulfillmentType: true,
    status: true,
    paymentStatus: true,
    version: true,
    subtotalInCents: true,
    deliveryFeeInCents: true,
    totalInCents: true,
    storeLocationSnapshot: true,
    deliveryAddressSnapshot: true,
    deliveryDistanceInMeters: true,
    createdAt: true,
    updatedAt: true,
    items: {
        orderBy: { id: "asc" },
        select: {
            id: true,
            productId: true,
            productName: true,
            productImage: true,
            unitPriceInCents: true,
            quantity: true,
            notes: true,
            lineTotalInCents: true,
        },
    },
    statusHistory: {
        orderBy: { orderVersion: "asc" },
        select: {
            orderVersion: true,
            fromStatus: true,
            toStatus: true,
            createdAt: true,
        },
    },
    cancellationRequests: {
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: {
            id: true,
            status: true,
            createdAt: true,
            decidedAt: true,
            reason: true,
            customerComment: true,
            decisionComment: true,
            refunds: {
                orderBy: [{ attemptNumber: "desc" }, { id: "desc" }],
                select: {
                    id: true,
                    attemptNumber: true,
                    status: true,
                    amountInCents: true,
                    currency: true,
                    failureReason: true,
                    createdAt: true,
                    updatedAt: true,
                    processedAt: true,
                },
            },
        },
    },
} satisfies Prisma.OrderSelect;

export type OrderDetails = Prisma.OrderGetPayload<{ select: typeof orderDetailsSelect }>;
