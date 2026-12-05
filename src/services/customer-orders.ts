import "server-only";

import z from "zod";
import { auth } from "@/auth";
import { getCurrentDemoSession } from "@/lib/demo-session-cookie";

export async function getDemoCustomerOrders(expectedContextId: string, expectedUserId: string) {
    const contextId = z.uuid().parse(expectedContextId);
    const userId = z.uuid().parse(expectedUserId);

    const customerSession = await auth();

    const demoSession = await getCurrentDemoSession();

    if (
        !customerSession ||
        !demoSession ||
        demoSession.contextId !== contextId ||
        customerSession.user.contextId !== contextId ||
        customerSession.user.id !== userId ||
        customerSession.user.role !== "CUSTOMER"
    ) {
        throw new Error("A conta ou a demonstração mudou. Atualize a página.");
    }

    const { prisma } = await import("@/lib/prisma");

    return prisma.order.findMany({
        where: {
            contextId,
            userId,
            user: {
                is: {
                    role: "CUSTOMER",
                },
            },
            context: {
                type: "DEMO",
                demoSession: {
                    is: {
                        id: demoSession.id,
                        expiresAt: { gt: new Date() },
                    },
                },
            },
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: {
            id: true,
            restaurantName: true,
            fulfillmentType: true,
            status: true,
            paymentStatus: true,
            totalInCents: true,
            createdAt: true,
            updatedAt: true,
            version: true,
        },
    });
}
