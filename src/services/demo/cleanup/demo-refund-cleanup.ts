import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { processDemoRefund } from "@/services/payments/refunds/refund";

export async function getDemoPendingRefundsForCleanup(contextId: string) {
    const { prisma } = await import("@/lib/prisma");

    return prisma.refund.findMany({
        where: {
            contextId,
            status: {
                in: ["PENDING", "REQUIRES_ACTION"],
            },
            livemode: false,
            payment: {
                is: {
                    order: {
                        is: {
                            context: {
                                type: "DEMO",
                            },
                        },
                    },
                },
            },
        },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: {
            id: true,
            contextId: true,
        },
    });
}

export async function processDemoRefundsForCleanup(contextId: string) {
    const refunds = await getDemoPendingRefundsForCleanup(contextId);

    for (const refund of refunds) {
        await processDemoRefund(refund.id, refund.contextId);
    }
}

export async function hasPendingDemoRefundsForCleanup(
    tx: Prisma.TransactionClient,
    contextId: string,
): Promise<boolean> {
    const refund = await tx.refund.findFirst({
        where: {
            contextId,
            status: {
                in: ["PENDING", "REQUIRES_ACTION"],
            },
        },
        select: {
            id: true,
        },
    });

    return refund !== null;
}
