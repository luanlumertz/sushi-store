import "server-only";

import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { resumeDemoRefundInputSchema } from "@/schemas/refund";
import { processDemoRefund } from "@/services/payments/refunds/refund";

export async function prepareDemoRefundResume(input: unknown) {
    const data = resumeDemoRefundInputSchema.parse(input);
    const session = await getCurrentDemoSession();

    if (!session || session.contextId !== data.contextId) {
        throw new Error("A sessão Demo é inválida ou foi alterada.");
    }

    const { prisma } = await import("@/lib/prisma");

    const refund = await prisma.refund.findUnique({
        where: {
            id_contextId: {
                id: data.refundId,
                contextId: session.contextId,
            },
            orderId: data.orderId,
            status: {
                in: ["PENDING", "REQUIRES_ACTION"],
            },
            livemode: false,
            currency: "brl",
            cancellationRequest: {
                is: {
                    status: "APPROVED",
                    decidedAt: { not: null },
                },
            },
            payment: {
                is: {
                    status: "REFUND_PENDING",
                    livemode: false,
                    currency: "brl",
                    order: {
                        is: {
                            id: data.orderId,
                            version: data.expectedVersion,
                            status: "CANCELLED",
                            paymentStatus: "REFUND_PENDING",
                            context: {
                                type: "DEMO",
                                demoSession: {
                                    is: {
                                        id: session.id,
                                        expiresAt: { gt: new Date() },
                                    },
                                },
                            },
                        },
                    },
                },
            },
        },
        select: {
            id: true,
            contextId: true,
            orderId: true,
            status: true,
        },
    });

    if (!refund) {
        throw new Error(
            "A tentativa não está disponível para retomada ou o pedido mudou. Atualize os detalhes.",
        );
    }

    return {
        data,
        session,
        refund,
    };
}

export async function resumeDemoRefund(input: unknown) {
    const { refund } = await prepareDemoRefundResume(input);

    const result = await processDemoRefund(refund.id, refund.contextId);

    if (result.kind === "missing") {
        throw new Error("A tentativa não está mais disponível. Atualize os detalhes do pedido.");
    }

    return {
        contextId: refund.contextId,
        orderId: refund.orderId,
        refundId: refund.id,
        refundStatus: result.refund.status,
    };
}
