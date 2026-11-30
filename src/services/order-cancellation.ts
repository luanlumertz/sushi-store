import "server-only";

import { getCurrentDemoSession } from "@/lib/demo-session-cookie";
import { getCurrentDemoGuestSession } from "@/lib/guest-session-cookie";
import { canCancelUnpaidOrder } from "@/lib/order-cancellation";
import { cancelUnpaidDemoOrderInputSchema } from "@/schemas/order";
import { getDemoOrderById } from "@/services/order";
import { expireDemoCheckoutIfOpen } from "@/lib/expire-demo-checkout";
import { getStripe } from "@/lib/stripe";
import { Prisma } from "@/generated/prisma/client";

export async function prepareUnpaidDemoOrderCancellation(input: unknown) {
    const data = cancelUnpaidDemoOrderInputSchema.parse(input);
    const session = await getCurrentDemoSession();

    if (!session || session.contextId !== data.contextId) {
        throw new Error("A sessão Demo é inválida ou foi alterada.");
    }

    const guestSession = await getCurrentDemoGuestSession(data.contextId);

    if (!guestSession) {
        throw new Error("Nenhuma sessão de visitante válida encontrada.");
    }

    const order = await getDemoOrderById(data.orderId);

    if (!order || order.contextId !== data.contextId) {
        throw new Error("Pedido não encontrado.");
    }

    if (order.version !== data.expectedVersion) {
        throw new Error("O pedido mudou. Atualize o acompanhamento.");
    }

    if (!canCancelUnpaidOrder(order)) {
        throw new Error("A situação atual do pedido não permite cancelar sem pagamento.");
    }

    return {
        data,
        session,
        guestSession,
        order,
    };
}

export async function getLatestDemoPaymentForCancellation(
    prepared: Awaited<ReturnType<typeof prepareUnpaidDemoOrderCancellation>>,
) {
    const { data, session, guestSession, order } = prepared;
    const { prisma } = await import("@/lib/prisma");
    const now = new Date();

    const currentOrder = await prisma.order.findUnique({
        where: {
            id_contextId: {
                id: data.orderId,
                contextId: session.contextId,
            },
            guestSessionId: guestSession.id,
            version: data.expectedVersion,
            status: "AWAITING_PAYMENT",
            paymentStatus: {
                in: ["PENDING", "FAILED", "EXPIRED"],
            },
            totalInCents: order.totalInCents,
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
            payments: {
                orderBy: { attemptNumber: "desc" },
                take: 1,
            },
        },
    });

    if (!currentOrder) {
        throw new Error("O pedido ou a sessão mudou. Atualize o acompanhamento antes de cancelar.");
    }

    return currentOrder.payments[0] ?? null;
}

export async function expireDemoCheckoutForCancellation(
    prepared: Awaited<ReturnType<typeof prepareUnpaidDemoOrderCancellation>>,
    payment: Awaited<ReturnType<typeof getLatestDemoPaymentForCancellation>>,
) {
    if (!payment) {
        return null;
    }

    if (
        payment.livemode ||
        payment.currency !== "brl" ||
        payment.orderId !== prepared.order.id ||
        payment.contextId !== prepared.session.contextId ||
        payment.amountInCents !== prepared.order.totalInCents ||
        !["PENDING", "FAILED", "EXPIRED"].includes(payment.status)
    ) {
        throw new Error("A tentativa de pagamento não permite esse cancelamento.");
    }

    if (!payment.stripeCheckoutSessionId) {
        throw new Error(
            "Existe uma tentativa sem Checkout identificado. Tente abrir o pagamento novamente antes de cancelar.",
        );
    }

    const checkout = await getStripe().checkout.sessions.retrieve(payment.stripeCheckoutSessionId);

    const paymentIntentId =
        typeof checkout.payment_intent === "string"
            ? checkout.payment_intent
            : checkout.payment_intent?.id;

    if (
        checkout.id !== payment.stripeCheckoutSessionId ||
        checkout.livemode ||
        checkout.mode !== "payment" ||
        checkout.currency !== payment.currency ||
        checkout.amount_total !== payment.amountInCents ||
        checkout.client_reference_id !== payment.orderId ||
        checkout.metadata?.contextId !== payment.contextId ||
        checkout.metadata?.orderId !== payment.orderId ||
        checkout.metadata?.paymentId !== payment.id ||
        !payment.expiresAt ||
        checkout.expires_at * 1000 !== payment.expiresAt.getTime() ||
        (payment.stripePaymentIntentId !== null &&
            payment.stripePaymentIntentId !== paymentIntentId)
    ) {
        throw new Error("O Checkout Stripe não corresponde à tentativa registrada.");
    }

    const closedCheckout = await expireDemoCheckoutIfOpen(checkout);

    if (closedCheckout.status === "complete" || closedCheckout.payment_status === "paid") {
        throw new Error(
            "O Checkout já foi concluído. Aguarde a confirmação do pagamento e atualize o acompanhamento.",
        );
    }

    if (closedCheckout.status !== "expired" || closedCheckout.payment_status !== "unpaid") {
        throw new Error("Não foi possível confirmar o encerramento do Checkout.");
    }

    return closedCheckout;
}

export async function getCurrentDemoOrderForCancellation(
    tx: Prisma.TransactionClient,
    prepared: Awaited<ReturnType<typeof prepareUnpaidDemoOrderCancellation>>,
) {
    const { data, session, guestSession } = prepared;
    const now = new Date();

    const order = await tx.order.findUnique({
        where: {
            id_contextId: {
                id: data.orderId,
                contextId: session.contextId,
            },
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
            totalInCents: true,
            payments: {
                orderBy: { attemptNumber: "desc" },
                take: 1,
            },
        },
    });

    if (
        !order ||
        !canCancelUnpaidOrder(order) ||
        order.totalInCents !== prepared.order.totalInCents
    ) {
        throw new Error("O pedido deixou de estar disponível para cancelamento sem pagamento.");
    }

    return order;
}

export function validateDemoOrderForCancellation(
    prepared: Awaited<ReturnType<typeof prepareUnpaidDemoOrderCancellation>>,
    payment: Awaited<ReturnType<typeof getLatestDemoPaymentForCancellation>>,
    closedCheckout: Awaited<ReturnType<typeof expireDemoCheckoutForCancellation>>,
    currentOrder: Awaited<ReturnType<typeof getCurrentDemoOrderForCancellation>>,
) {
    const currentPayment = currentOrder.payments[0] ?? null;

    if ((currentPayment?.id ?? null) !== (payment?.id ?? null)) {
        throw new Error(
            "A tentativa de pagamento mudou. Atualize o acompanhamento antes de cancelar.",
        );
    }

    if (currentPayment) {
        const paymentIntentId =
            typeof closedCheckout?.payment_intent === "string"
                ? closedCheckout.payment_intent
                : closedCheckout?.payment_intent?.id;

        if (
            !closedCheckout ||
            closedCheckout.status !== "expired" ||
            closedCheckout.payment_status !== "unpaid" ||
            currentPayment.stripeCheckoutSessionId !== closedCheckout.id ||
            currentPayment.livemode ||
            currentPayment.currency !== "brl" ||
            currentPayment.orderId !== currentOrder.id ||
            currentPayment.contextId !== currentOrder.contextId ||
            currentPayment.amountInCents !== currentOrder.totalInCents ||
            !["PENDING", "FAILED", "EXPIRED"].includes(currentPayment.status) ||
            (currentPayment.stripePaymentIntentId !== null &&
                currentPayment.stripePaymentIntentId !== paymentIntentId)
        ) {
            throw new Error("A tentativa de pagamento deixou de permitir esse cancelamento.");
        }
    }

    const expirationUpdatedVersion =
        payment !== null &&
        currentPayment !== null &&
        closedCheckout !== null &&
        ["PENDING", "FAILED"].includes(payment.status) &&
        ["PENDING", "FAILED"].includes(prepared.order.paymentStatus) &&
        currentPayment.status === "EXPIRED" &&
        currentOrder.paymentStatus === "EXPIRED" &&
        currentOrder.version === prepared.data.expectedVersion + 1;

    if (currentOrder.version !== prepared.data.expectedVersion && !expirationUpdatedVersion) {
        throw new Error("O pedido mudou. Atualize o acompanhamento antes de cancelar.");
    }

    return currentPayment;
}

export async function applyUnpaidDemoOrderCancellation(
    tx: Prisma.TransactionClient,
    prepared: Awaited<ReturnType<typeof prepareUnpaidDemoOrderCancellation>>,
    payment: Awaited<ReturnType<typeof getLatestDemoPaymentForCancellation>>,
    closedCheckout: Awaited<ReturnType<typeof expireDemoCheckoutForCancellation>>,
) {
    const order = await getCurrentDemoOrderForCancellation(tx, prepared);

    const currentPayment = validateDemoOrderForCancellation(
        prepared,
        payment,
        closedCheckout,
        order,
    );

    if (currentPayment && closedCheckout) {
        const paymentIntentId =
            typeof closedCheckout.payment_intent === "string"
                ? closedCheckout.payment_intent
                : closedCheckout.payment_intent?.id;

        await tx.payment.update({
            where: {
                id_contextId: {
                    id: currentPayment.id,
                    contextId: currentPayment.contextId,
                },
                status: currentPayment.status,
                stripeCheckoutSessionId: closedCheckout.id,
            },
            data: {
                status: "EXPIRED",
                ...(paymentIntentId ? { stripePaymentIntentId: paymentIntentId } : {}),
            },
        });
    }

    const now = new Date();

    return tx.order.update({
        where: {
            id_contextId: {
                id: order.id,
                contextId: order.contextId,
            },
            version: order.version,
            status: "AWAITING_PAYMENT",
            paymentStatus: order.paymentStatus,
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
            status: "CANCELLED",
            paymentStatus: currentPayment ? "EXPIRED" : order.paymentStatus,
            version: { increment: 1 },
            statusHistory: {
                create: {
                    orderVersion: order.version + 1,
                    fromStatus: order.status,
                    toStatus: "CANCELLED",
                    source: "CUSTOMER",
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

export async function cancelUnpaidDemoOrder(input: unknown) {
    const prepared = await prepareUnpaidDemoOrderCancellation(input);
    const payment = await getLatestDemoPaymentForCancellation(prepared);

    const closedCheckout = await expireDemoCheckoutForCancellation(prepared, payment);

    const { prisma } = await import("@/lib/prisma");
    const maxAttempts = 3;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
            return await prisma.$transaction(
                (tx) => applyUnpaidDemoOrderCancellation(tx, prepared, payment, closedCheckout),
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

    throw new Error("Não foi possível concluir o cancelamento.");
}
