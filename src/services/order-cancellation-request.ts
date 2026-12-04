import "server-only";

import { getCurrentDemoSession } from "@/lib/demo-session-cookie";
import { getCurrentDemoGuestSession } from "@/lib/guest-session-cookie";
import {
    decideDemoOrderCancellationInputSchema,
    requestPaidDemoOrderCancellationInputSchema,
} from "@/schemas/order";
import { canRequestPaidOrderCancellation } from "@/lib/order-cancellation";
import { Prisma, type DemoSimulationMode } from "@/generated/prisma/client";
import { DEMO_CANCELLATION_APPROVAL_DELAY_MS } from "@/lib/demo-simulation";

export async function preparePaidDemoOrderCancellationRequest(input: unknown) {
    const data = requestPaidDemoOrderCancellationInputSchema.parse(input);
    const session = await getCurrentDemoSession();

    if (!session || session.contextId !== data.contextId) {
        throw new Error("A sessão Demo é inválida ou foi alterada.");
    }

    const guestSession = await getCurrentDemoGuestSession(data.contextId);

    if (!guestSession) {
        throw new Error("Nenhuma sessão de visitante válida encontrada.");
    }

    return {
        data,
        session,
        guestSession,
    };
}

export async function getCurrentDemoOrderForCancellationRequest(
    tx: Prisma.TransactionClient,
    prepared: Awaited<ReturnType<typeof preparePaidDemoOrderCancellationRequest>>,
) {
    const { data, session, guestSession } = prepared;
    const now = new Date();

    const order = await tx.order.findUnique({
        where: {
            id_contextId: {
                id: data.orderId,
                contextId: session.contextId,
            },
            version: data.expectedVersion,
            guestSessionId: guestSession.id,
            guestSession: {
                is: {
                    expiresAt: { gt: now },
                },
            },
            context: {
                type: "DEMO",
                demoSession: {
                    is: {
                        id: session.id,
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
            version: true,
            cancellationRequests: {
                where: { status: "PENDING" },
                take: 1,
                select: { id: true },
            },
        },
    });

    if (!order) {
        throw new Error("O pedido não foi encontrado ou mudou. Atualize o acompanhamento.");
    }

    if (
        !canRequestPaidOrderCancellation({
            ...order,
            hasPendingCancellationRequest: order.cancellationRequests.length > 0,
        })
    ) {
        throw new Error("A situação atual do pedido não permite solicitar cancelamento.");
    }

    return order;
}

export async function applyPaidDemoOrderCancellationRequest(
    tx: Prisma.TransactionClient,
    prepared: Awaited<ReturnType<typeof preparePaidDemoOrderCancellationRequest>>,
) {
    const order = await getCurrentDemoOrderForCancellationRequest(tx, prepared);
    const now = new Date();

    return tx.order.update({
        where: {
            id_contextId: {
                id: order.id,
                contextId: order.contextId,
            },
            version: order.version,
            status: "RECEIVED",
            paymentStatus: "PAID",
            cancellationRequests: {
                none: { status: "PENDING" },
            },
            guestSessionId: prepared.guestSession.id,
            guestSession: {
                is: {
                    expiresAt: { gt: now },
                },
            },
            context: {
                type: "DEMO",
                demoSession: {
                    is: {
                        id: prepared.session.id,
                        expiresAt: { gt: now },
                    },
                },
            },
        },
        data: {
            nextSimulationAt: null,
            version: { increment: 1 },
            cancellationRequests: {
                create: {
                    status: "PENDING",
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
        },
    });
}

export async function requestPaidDemoOrderCancellation(input: unknown) {
    const prepared = await preparePaidDemoOrderCancellationRequest(input);
    const { prisma } = await import("@/lib/prisma");
    const maxAttempts = 3;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
            return await prisma.$transaction(
                (tx) => applyPaidDemoOrderCancellationRequest(tx, prepared),
                {
                    isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
                },
            );
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === "P2034" &&
                attempt < maxAttempts - 1
            ) {
                continue;
            }

            throw error;
        }
    }

    throw new Error("Não foi possível registrar a solicitação de cancelamento.");
}

export async function prepareDemoOrderCancellationDecision(
    input: unknown,
    expectedMode: DemoSimulationMode = "MANUAL",
) {
    const data = decideDemoOrderCancellationInputSchema.parse(input);
    const session = await getCurrentDemoSession();

    if (!session || session.contextId !== data.contextId) {
        throw new Error("A sessão Demo é inválida ou foi alterada.");
    }

    if (session.simulationMode !== expectedMode) {
        throw new Error(
            "O modo da Demo mudou. Confira o controle da simulação antes de decidir o cancelamento.",
        );
    }

    return {
        data,
        session,
        expectedMode,
    };
}

export async function getCurrentDemoCancellationRequestForDecision(
    tx: Prisma.TransactionClient,
    prepared: Awaited<ReturnType<typeof prepareDemoOrderCancellationDecision>>,
) {
    const { data, session } = prepared;

    const request = await tx.orderCancellationRequest.findUnique({
        where: {
            id_contextId: {
                id: data.cancellationRequestId,
                contextId: session.contextId,
            },
            ...(prepared.expectedMode === "AUTOMATIC"
                ? {
                      createdAt: {
                          lte: new Date(Date.now() - DEMO_CANCELLATION_APPROVAL_DELAY_MS),
                      },
                  }
                : {}),
            orderId: data.orderId,
            status: "PENDING",
            decidedAt: null,
            order: {
                version: data.expectedVersion,
                status: "RECEIVED",
                paymentStatus: "PAID",
                context: {
                    type: "DEMO",
                    demoSession: {
                        is: {
                            id: session.id,
                            simulationMode: prepared.expectedMode,
                            expiresAt: { gt: new Date() },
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
            order: {
                select: {
                    id: true,
                    contextId: true,
                    status: true,
                    paymentStatus: true,
                    version: true,
                    totalInCents: true,
                    payments: {
                        where: { status: "PAID" },
                        orderBy: { attemptNumber: "desc" },
                        take: 2,
                    },
                },
            },
        },
    });

    if (!request) {
        throw new Error(
            "A solicitação não está mais disponível para decisão ou o pedido mudou. Atualize os detalhes.",
        );
    }

    return request;
}

export async function applyDemoOrderCancellationRejection(
    tx: Prisma.TransactionClient,
    prepared: Awaited<ReturnType<typeof prepareDemoOrderCancellationDecision>>,
) {
    const request = await getCurrentDemoCancellationRequestForDecision(tx, prepared);

    const order = request.order;
    const now = new Date();

    return tx.order.update({
        where: {
            id_contextId: {
                id: order.id,
                contextId: order.contextId,
            },
            version: order.version,
            status: "RECEIVED",
            paymentStatus: "PAID",
            cancellationRequests: {
                some: {
                    id: request.id,
                    status: "PENDING",
                    decidedAt: null,
                },
            },
            context: {
                type: "DEMO",
                demoSession: {
                    is: {
                        id: prepared.session.id,
                        simulationMode: prepared.expectedMode,
                        expiresAt: { gt: now },
                    },
                },
            },
        },
        data: {
            version: { increment: 1 },
            cancellationRequests: {
                update: {
                    where: {
                        id_contextId: {
                            id: request.id,
                            contextId: request.contextId,
                        },
                        status: "PENDING",
                        decidedAt: null,
                    },
                    data: {
                        status: "REJECTED",
                        decidedAt: now,
                    },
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
        },
    });
}

export async function rejectDemoOrderCancellationRequest(input: unknown) {
    const prepared = await prepareDemoOrderCancellationDecision(input);
    const { prisma } = await import("@/lib/prisma");
    const maxAttempts = 3;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
            return await prisma.$transaction(
                (tx) => applyDemoOrderCancellationRejection(tx, prepared),
                {
                    isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
                },
            );
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === "P2034" &&
                attempt < maxAttempts - 1
            ) {
                continue;
            }

            throw error;
        }
    }

    throw new Error("Não foi possível rejeitar a solicitação de cancelamento.");
}
