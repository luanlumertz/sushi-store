import "server-only";

import { cartPaymentQuerySchema } from "@/schemas/cart";
import { buildDemoOrderAccessWhere, getDemoOrderAccess } from "@/services/access/demo-order-access";

export async function getDemoCartOrderPayments(input: unknown) {
    const data = cartPaymentQuerySchema.parse(input);
    const access = await getDemoOrderAccess(data.contextId);
    if (!access) return null;

    const { prisma } = await import("@/lib/prisma");
    return prisma.order.findMany({
        where: {
            id: { in: data.orderIds },
            AND: [buildDemoOrderAccessWhere(access)],
        },
        select: { id: true, status: true, paymentStatus: true },
    });
}
