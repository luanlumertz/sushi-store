import "server-only";

import {
    getValidatedDemoRefundCharge,
    assertNoBlockingDemoRefunds,
    buildDemoRefundParams,
} from "@/services/payments/refunds/refund-validation";

import { runSerializableTransaction } from "@/lib/prisma-transaction";

import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { retryDemoRefundInputSchema } from "@/schemas/refund";
import { Prisma } from "@/generated/prisma/client";
import { getStripe } from "@/lib/stripe/client";
import {
    getDemoRefundForProcessing,
    getDemoRefundStatusFromStripe,
    processDemoRefund,
    validateDemoRefundParams,
    validateStripeRefundForDemo,
} from "@/services/payments/refunds/refund";
import { randomUUID } from "node:crypto";

export async function prepareDemoRefundRetry(input: unknown) {
    const data = retryDemoRefundInputSchema.parse(input);
    const session = await getCurrentDemoSession();

    if (!session || session.contextId !== data.contextId) {
        throw new Error("A sessão Demo é inválida ou foi alterada.");
    }

    return {
        data,
        session,
    };
}

export async function getCurrentDemoRefundForRetry(
    tx: Prisma.TransactionClient,
    prepared: Awaited<ReturnType<typeof prepareDemoRefundRetry>>,
) {
    const { data, session } = prepared;

    const activeSession = await tx.demoSession.findUnique({
        where: {
            id: session.id,
            contextId: data.contextId,
            expiresAt: { gt: new Date() },
        },
        select: { id: true },
    });

    if (!activeSession) {
        throw new Error("A sessão expirou ou a demonstração mudou.");
    }

    const refund = await getDemoRefundForProcessing(tx, data.refundId, data.contextId);

    const stripeRefundId = refund?.stripeRefundId;

    if (
        !refund ||
        refund.orderId !== data.orderId ||
        refund.payment.order.version !== data.expectedVersion ||
        refund.payment.status !== "REFUND_PENDING" ||
        refund.payment.order.paymentStatus !== "REFUND_PENDING" ||
        !["FAILED", "CANCELED"].includes(refund.status) ||
        !refund.processedAt ||
        !stripeRefundId
    ) {
        throw new Error(
            "A tentativa não permite uma nova solicitação ou o pedido mudou. Atualize os detalhes.",
        );
    }

    validateDemoRefundParams(refund);

    const history = await tx.refund.findMany({
        where: {
            paymentId: refund.paymentId,
            contextId: refund.contextId,
        },
        orderBy: { attemptNumber: "desc" },
        select: {
            id: true,
            status: true,
            attemptNumber: true,
        },
    });

    const latest = history[0];

    if (
        !latest ||
        latest.id !== refund.id ||
        history.some((attempt) => !["FAILED", "CANCELED"].includes(attempt.status))
    ) {
        throw new Error(
            "Existe uma tentativa mais recente, ativa ou confirmada para esse pagamento.",
        );
    }

    if (latest.attemptNumber >= 2_147_483_647) {
        throw new Error("O limite de tentativas de reembolso foi atingido.");
    }

    return {
        refund: {
            ...refund,
            stripeRefundId,
        },
        attemptNumber: latest.attemptNumber + 1,
    };
}

export async function getDemoStripeRefundForRetry(
    state: Awaited<ReturnType<typeof getCurrentDemoRefundForRetry>>,
) {
    const { refund } = state;

    const stripeRefund = await getStripe().refunds.retrieve(refund.stripeRefundId);

    validateStripeRefundForDemo(refund, stripeRefund);

    const status = getDemoRefundStatusFromStripe(stripeRefund.status);

    if (!["FAILED", "CANCELED"].includes(status) || status !== refund.status) {
        throw new Error(
            "O estado do reembolso no Stripe não permite uma nova tentativa ou mudou. Atualize os detalhes.",
        );
    }

    return stripeRefund;
}

export async function prepareValidatedDemoRefundRetry(input: unknown) {
    const prepared = await prepareDemoRefundRetry(input);
    const { prisma } = await import("@/lib/prisma");

    const state = await getCurrentDemoRefundForRetry(prisma, prepared);

    const stripeRefund = await getDemoStripeRefundForRetry(state);

    await getValidatedDemoRefundCharge(
        { ...state.refund.payment, stripePaymentIntentId: state.refund.stripePaymentIntentId },
        {
            paymentIntent: "O PaymentIntent não corresponde ao pagamento deste pedido.",
            charge: "A situação atual da cobrança não permite uma nova tentativa de reembolso integral.",
        },
    );
    await assertNoBlockingDemoRefunds(
        state.refund,
        "O pagamento possui um reembolso que impede uma nova tentativa.",
    );

    return {
        ...prepared,
        state,
        stripeRefund,
    };
}

export async function getCurrentDemoStateForRefundRetry(
    tx: Prisma.TransactionClient,
    prepared: Awaited<ReturnType<typeof prepareValidatedDemoRefundRetry>>,
) {
    const current = await getCurrentDemoRefundForRetry(tx, prepared);
    const { refund } = current;
    const previous = prepared.state.refund;

    if (
        current.attemptNumber !== prepared.state.attemptNumber ||
        refund.status !== previous.status ||
        refund.stripeRefundId !== previous.stripeRefundId ||
        refund.stripePaymentIntentId !== previous.stripePaymentIntentId ||
        refund.paymentId !== previous.paymentId ||
        refund.cancellationRequestId !== previous.cancellationRequestId ||
        refund.amountInCents !== previous.amountInCents ||
        refund.currency !== previous.currency ||
        refund.updatedAt.getTime() !== previous.updatedAt.getTime() ||
        refund.payment.updatedAt.getTime() !== previous.payment.updatedAt.getTime()
    ) {
        throw new Error(
            "Os dados do reembolso mudaram durante a operação. Atualize os detalhes do pedido.",
        );
    }

    validateStripeRefundForDemo(refund, prepared.stripeRefund);

    const stripeStatus = getDemoRefundStatusFromStripe(prepared.stripeRefund.status);

    if (stripeStatus !== refund.status) {
        throw new Error("O resultado confirmado no Stripe não corresponde à tentativa atual.");
    }

    return current;
}

export async function applyDemoRefundRetry(
    tx: Prisma.TransactionClient,
    prepared: Awaited<ReturnType<typeof prepareValidatedDemoRefundRetry>>,
) {
    const state = await getCurrentDemoStateForRefundRetry(tx, prepared);
    const previous = state.refund;
    const previousOrder = previous.payment.order;

    const newRefundId = randomUUID();
    const refundParams = buildDemoRefundParams(state.refund, newRefundId);

    const order = await tx.order.update({
        where: {
            id_contextId: {
                id: previousOrder.id,
                contextId: previousOrder.contextId,
            },
            version: previousOrder.version,
            status: "CANCELLED",
            paymentStatus: "REFUND_PENDING",
            context: {
                type: "DEMO",
                demoSession: {
                    is: {
                        id: prepared.session.id,
                        expiresAt: { gt: new Date() },
                    },
                },
            },
        },
        data: {
            version: { increment: 1 },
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

    const refund = await tx.refund.create({
        data: {
            id: newRefundId,
            orderId: order.id,
            contextId: order.contextId,
            paymentId: previous.paymentId,
            cancellationRequestId: previous.cancellationRequestId,
            attemptNumber: state.attemptNumber,
            status: "PENDING",
            amountInCents: previous.amountInCents,
            currency: previous.currency,
            livemode: false,
            refundParams,
            stripePaymentIntentId: previous.stripePaymentIntentId,
        },
    });

    return {
        order,
        refund,
    };
}

export async function reserveDemoRefundRetry(input: unknown) {
    const prepared = await prepareValidatedDemoRefundRetry(input);

    return await runSerializableTransaction((tx) => applyDemoRefundRetry(tx, prepared));
}

export async function retryDemoRefund(input: unknown) {
    const { order, refund } = await reserveDemoRefundRetry(input);

    const reservation = {
        contextId: order.contextId,
        orderId: order.id,
        refundId: refund.id,
    };

    try {
        const result = await processDemoRefund(refund.id, refund.contextId);

        return {
            ...reservation,
            refundStatus: result.kind === "missing" ? null : result.refund.status,
        };
    } catch (error) {
        console.error("Falha ao processar nova tentativa de reembolso:", {
            refundId: refund.id,
            contextId: refund.contextId,
            error,
        });

        return {
            ...reservation,
            refundStatus: null,
        };
    }
}
