import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { getNextOrderStatus } from "@/rules/order-transitions";
import {
    DEMO_CANCELLATION_APPROVAL_DELAY_MS,
    getNextDemoOrderAdvanceAt,
} from "@/rules/demo-simulation";
import z from "zod";
import { approveDemoOrderCancellationRequest } from "@/services/orders/cancellations/order-cancellation-approval";

type DemoSimulationSession = NonNullable<Awaited<ReturnType<typeof getCurrentDemoSession>>>;

export async function getDemoOrdersDueForAdvance(
    tx: Prisma.TransactionClient,
    session: DemoSimulationSession,
    now: Date,
) {
    return tx.order.findMany({
        where: {
            contextId: session.contextId,
            paymentStatus: "PAID",
            status: {
                in: ["RECEIVED", "PREPARING", "OUT_FOR_DELIVERY", "READY_FOR_PICKUP"],
            },
            nextSimulationAt: { lte: now },
            cancellationRequests: {
                none: { status: "PENDING" },
            },
            context: {
                type: "DEMO",
                demoSession: {
                    is: {
                        id: session.id,
                        simulationMode: "AUTOMATIC",
                        expiresAt: { gt: now },
                    },
                },
            },
        },
        orderBy: [{ nextSimulationAt: "asc" }, { id: "asc" }],
        take: 20,
        select: {
            id: true,
            contextId: true,
            status: true,
            paymentStatus: true,
            fulfillmentType: true,
            version: true,
            nextSimulationAt: true,
        },
    });
}

type ScheduledDemoOrder = Awaited<ReturnType<typeof getDemoOrdersDueForAdvance>>[number];

export async function getCurrentDemoOrderForAdvance(
    tx: Prisma.TransactionClient,
    session: DemoSimulationSession,
    scheduled: ScheduledDemoOrder,
    now: Date,
) {
    if (scheduled.contextId !== session.contextId || !scheduled.nextSimulationAt) {
        return null;
    }

    const order = await tx.order.findUnique({
        where: {
            id_contextId: {
                id: scheduled.id,
                contextId: session.contextId,
            },
            version: scheduled.version,
            status: scheduled.status,
            fulfillmentType: scheduled.fulfillmentType,
            paymentStatus: "PAID",
            nextSimulationAt: {
                equals: scheduled.nextSimulationAt,
                lte: now,
            },
            cancellationRequests: {
                none: { status: "PENDING" },
            },
            context: {
                type: "DEMO",
                demoSession: {
                    is: {
                        id: session.id,
                        simulationMode: "AUTOMATIC",
                        expiresAt: { gt: now },
                    },
                },
            },
        },
        select: {
            id: true,
            contextId: true,
            status: true,
            paymentStatus: true,
            fulfillmentType: true,
            version: true,
            nextSimulationAt: true,
        },
    });

    if (!order) {
        return null;
    }

    const nextStatus = getNextOrderStatus(order);

    if (!nextStatus) {
        return null;
    }

    return {
        order,
        nextStatus,
    };
}

export async function applyDemoOrderSimulationAdvance(
    tx: Prisma.TransactionClient,
    session: DemoSimulationSession,
    scheduled: ScheduledDemoOrder,
    now: Date,
) {
    const current = await getCurrentDemoOrderForAdvance(tx, session, scheduled, now);

    if (!current) {
        return null;
    }

    const { order, nextStatus } = current;

    const nextSimulationAt = getNextDemoOrderAdvanceAt(
        {
            ...order,
            status: nextStatus,
            simulationMode: "AUTOMATIC",
            hasPendingCancellationRequest: false,
        },
        now,
    );

    return tx.order.update({
        where: {
            id_contextId: {
                id: order.id,
                contextId: session.contextId,
            },
            version: order.version,
            status: order.status,
            fulfillmentType: order.fulfillmentType,
            paymentStatus: "PAID",
            nextSimulationAt: {
                equals: order.nextSimulationAt,
                lte: now,
            },
            cancellationRequests: {
                none: { status: "PENDING" },
            },
            context: {
                type: "DEMO",
                demoSession: {
                    is: {
                        id: session.id,
                        simulationMode: "AUTOMATIC",
                        expiresAt: { gt: now },
                    },
                },
            },
        },
        data: {
            status: nextStatus,
            version: { increment: 1 },
            nextSimulationAt,
            statusHistory: {
                create: {
                    orderVersion: order.version + 1,
                    fromStatus: order.status,
                    toStatus: nextStatus,
                    source: "DEMO_SIMULATION",
                },
            },
        },
        select: {
            id: true,
            contextId: true,
            status: true,
            paymentStatus: true,
            version: true,
            updatedAt: true,
            nextSimulationAt: true,
        },
    });
}

export async function advanceScheduledDemoOrder(
    session: DemoSimulationSession,
    scheduled: ScheduledDemoOrder,
) {
    const { prisma } = await import("@/lib/prisma");
    const maxAttempts = 3;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
            return await prisma.$transaction(
                (tx) => applyDemoOrderSimulationAdvance(tx, session, scheduled, new Date()),
                {
                    isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
                },
            );
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError) {
                if (error.code === "P2025") {
                    return null;
                }

                if (error.code === "P2034" && attempt < maxAttempts - 1) {
                    continue;
                }
            }

            throw error;
        }
    }

    throw new Error("Não foi possível processar o avanço automático.");
}

export async function processDemoOrderAdvances(expectedContextId: string) {
    const contextId = z.uuid({ error: "Contexto inválido." }).parse(expectedContextId);

    const session = await getCurrentDemoSession();

    if (!session || session.contextId !== contextId) {
        throw new Error("A sessão Demo é inválida ou foi alterada.");
    }

    const { prisma } = await import("@/lib/prisma");

    const scheduledOrders = await getDemoOrdersDueForAdvance(prisma, session, new Date());

    const advancedOrderIds: string[] = [];
    let skipped = 0;

    for (const scheduled of scheduledOrders) {
        const order = await advanceScheduledDemoOrder(session, scheduled);

        if (order) {
            advancedOrderIds.push(order.id);
        } else {
            skipped++;
        }
    }

    return {
        contextId: session.contextId,
        selected: scheduledOrders.length,
        advancedOrderIds,
        skipped,
    };
}

export async function getDemoCancellationRequestsDueForApproval(
    tx: Prisma.TransactionClient,
    session: DemoSimulationSession,
    now: Date,
) {
    const cutoff = new Date(now.getTime() - DEMO_CANCELLATION_APPROVAL_DELAY_MS);

    return tx.orderCancellationRequest.findMany({
        where: {
            contextId: session.contextId,
            status: "PENDING",
            decidedAt: null,
            createdAt: { lte: cutoff },
            order: {
                is: {
                    status: "RECEIVED",
                    paymentStatus: "PAID",
                    context: {
                        type: "DEMO",
                        demoSession: {
                            is: {
                                id: session.id,
                                simulationMode: "AUTOMATIC",
                                expiresAt: { gt: now },
                            },
                        },
                    },
                },
            },
        },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        take: 5,
        select: {
            id: true,
            contextId: true,
            orderId: true,
            createdAt: true,
            order: {
                select: {
                    version: true,
                },
            },
        },
    });
}

type ScheduledDemoCancellationRequest = Awaited<
    ReturnType<typeof getDemoCancellationRequestsDueForApproval>
>[number];

export async function getCurrentDemoCancellationForAutomaticApproval(
    tx: Prisma.TransactionClient,
    session: DemoSimulationSession,
    scheduled: ScheduledDemoCancellationRequest,
    now: Date,
) {
    if (scheduled.contextId !== session.contextId) {
        return null;
    }

    const cutoff = new Date(now.getTime() - DEMO_CANCELLATION_APPROVAL_DELAY_MS);

    return tx.orderCancellationRequest.findUnique({
        where: {
            id_contextId: {
                id: scheduled.id,
                contextId: session.contextId,
            },
            orderId: scheduled.orderId,
            status: "PENDING",
            decidedAt: null,
            createdAt: { lte: cutoff },
            order: {
                is: {
                    version: scheduled.order.version,
                    status: "RECEIVED",
                    paymentStatus: "PAID",
                    context: {
                        type: "DEMO",
                        demoSession: {
                            is: {
                                id: session.id,
                                simulationMode: "AUTOMATIC",
                                expiresAt: { gt: now },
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
            order: {
                select: {
                    version: true,
                },
            },
        },
    });
}

export async function approveScheduledDemoCancellation(
    session: DemoSimulationSession,
    scheduled: ScheduledDemoCancellationRequest,
) {
    const { prisma } = await import("@/lib/prisma");
    const current = await getCurrentDemoCancellationForAutomaticApproval(
        prisma,
        session,
        scheduled,
        new Date(),
    );

    if (!current) {
        return null;
    }

    try {
        return await approveDemoOrderCancellationRequest(
            {
                contextId: session.contextId,
                orderId: current.orderId,
                cancellationRequestId: current.id,
                expectedVersion: current.order.version,
            },
            "AUTOMATIC",
        );
    } catch (error) {
        const stillCurrent = await getCurrentDemoCancellationForAutomaticApproval(
            prisma,
            session,
            scheduled,
            new Date(),
        );

        if (!stillCurrent) {
            return null;
        }

        throw error;
    }
}

export async function processDemoAutomaticCancellations(expectedContextId: string) {
    const contextId = z.uuid({ error: "Contexto inválido." }).parse(expectedContextId);
    const session = await getCurrentDemoSession();

    if (!session || session.contextId !== contextId) {
        throw new Error("A sessão Demo é inválida ou foi alterada.");
    }

    const { prisma } = await import("@/lib/prisma");
    const requests = await getDemoCancellationRequestsDueForApproval(prisma, session, new Date());
    const approvedOrderIds: string[] = [];
    let skipped = 0;
    let failed = 0;

    for (const request of requests) {
        try {
            const result = await approveScheduledDemoCancellation(session, request);

            if (result) {
                approvedOrderIds.push(result.orderId);
            } else {
                skipped++;
            }
        } catch (error) {
            failed++;
            console.error("Falha ao aprovar cancelamento automático:", {
                contextId: session.contextId,
                cancellationRequestId: request.id,
                error,
            });
        }
    }

    return {
        contextId: session.contextId,
        selected: requests.length,
        approvedOrderIds,
        skipped,
        failed,
    };
}

export async function processDemoSimulation(expectedContextId: string) {
    const cancellations = await processDemoAutomaticCancellations(expectedContextId);
    const advances = await processDemoOrderAdvances(expectedContextId);

    return {
        contextId: advances.contextId,
        selected: cancellations.selected + advances.selected,
        advancedOrderIds: advances.advancedOrderIds,
        approvedOrderIds: cancellations.approvedOrderIds,
        skipped: cancellations.skipped + advances.skipped,
        failed: cancellations.failed,
    };
}
