import "server-only";

import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { updateDemoSimulationModeInputSchema } from "@/schemas/demo-simulation";
import { Prisma } from "@/generated/prisma/client";
import { getNextDemoOrderAdvanceAt } from "@/rules/demo-simulation";

export async function prepareDemoSimulationModeUpdate(input: unknown) {
    const data = updateDemoSimulationModeInputSchema.parse(input);
    const session = await getCurrentDemoSession();

    if (!session || session.contextId !== data.contextId) {
        throw new Error("A sessão Demo é inválida ou foi alterada.");
    }

    if (session.simulationMode !== data.expectedMode) {
        throw new Error("O modo de simulação mudou. Atualize a página antes de continuar.");
    }

    if (data.simulationMode === data.expectedMode) {
        throw new Error("Escolha um modo diferente do atual.");
    }

    return {
        data,
        session,
    };
}

export async function getCurrentDemoSessionForModeUpdate(
    tx: Prisma.TransactionClient,
    prepared: Awaited<ReturnType<typeof prepareDemoSimulationModeUpdate>>,
    now: Date,
) {
    const { data, session } = prepared;

    const currentSession = await tx.demoSession.findUnique({
        where: {
            id: session.id,
            contextId: data.contextId,
            contextType: "DEMO",
            simulationMode: data.expectedMode,
            expiresAt: { gt: now },
        },
        select: {
            id: true,
            contextId: true,
            simulationMode: true,
            expiresAt: true,
        },
    });

    if (!currentSession) {
        throw new Error(
            "A sessão expirou ou o modo da Demo mudou. Atualize a página antes de continuar.",
        );
    }

    return currentSession;
}

export async function getDemoOrdersForModeUpdate(
    tx: Prisma.TransactionClient,
    session: Awaited<ReturnType<typeof getCurrentDemoSessionForModeUpdate>>,
) {
    return tx.order.findMany({
        where: {
            contextId: session.contextId,
            OR: [
                {
                    nextSimulationAt: { not: null },
                },
                {
                    paymentStatus: "PAID",
                    status: {
                        in: ["RECEIVED", "PREPARING", "OUT_FOR_DELIVERY", "READY_FOR_PICKUP"],
                    },
                },
            ],
        },
        orderBy: { id: "asc" },
        select: {
            id: true,
            contextId: true,
            status: true,
            paymentStatus: true,
            fulfillmentType: true,
            version: true,
            nextSimulationAt: true,
            cancellationRequests: {
                where: { status: "PENDING" },
                take: 1,
                select: { id: true },
            },
        },
    });
}

export async function applyDemoSimulationModeUpdate(
    tx: Prisma.TransactionClient,
    prepared: Awaited<ReturnType<typeof prepareDemoSimulationModeUpdate>>,
) {
    const now = new Date();
    const { data } = prepared;

    const currentSession = await getCurrentDemoSessionForModeUpdate(tx, prepared, now);

    const orders = await getDemoOrdersForModeUpdate(tx, currentSession);

    const session = await tx.demoSession.update({
        where: {
            id: currentSession.id,
            contextId: currentSession.contextId,
            contextType: "DEMO",
            simulationMode: data.expectedMode,
            expiresAt: { gt: now },
        },
        data: {
            simulationMode: data.simulationMode,
        },
        select: {
            id: true,
            contextId: true,
            simulationMode: true,
        },
    });

    let updatedOrders = 0;

    for (const order of orders) {
        const nextSimulationAt = getNextDemoOrderAdvanceAt(
            {
                ...order,
                simulationMode: data.simulationMode,
                hasPendingCancellationRequest: order.cancellationRequests.length > 0,
            },
            now,
        );

        if (order.nextSimulationAt?.getTime() === nextSimulationAt?.getTime()) {
            continue;
        }

        await tx.order.update({
            where: {
                id_contextId: {
                    id: order.id,
                    contextId: session.contextId,
                },
                version: order.version,
                status: order.status,
                paymentStatus: order.paymentStatus,
                fulfillmentType: order.fulfillmentType,
                nextSimulationAt: order.nextSimulationAt,
            },
            data: {
                nextSimulationAt,
                version: { increment: 1 },
            },
            select: { id: true },
        });

        updatedOrders++;
    }

    return {
        session,
        updatedOrders,
    };
}

export async function updateDemoSimulationMode(input: unknown) {
    const prepared = await prepareDemoSimulationModeUpdate(input);
    const { prisma } = await import("@/lib/prisma");
    const maxAttempts = 3;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
            return await prisma.$transaction((tx) => applyDemoSimulationModeUpdate(tx, prepared), {
                isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
            });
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

    throw new Error("Não foi possível alterar o modo da simulação.");
}
