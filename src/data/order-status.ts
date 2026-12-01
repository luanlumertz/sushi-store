import type {
    CancellationRequestStatus,
    OrderStatus,
    PaymentStatus,
} from "@/generated/prisma/client";

export const orderStatusLabels = {
    AWAITING_PAYMENT: "Aguardando pagamento",
    RECEIVED: "Pedido recebido",
    PREPARING: "Em preparo",
    OUT_FOR_DELIVERY: "Saiu para entrega",
    DELIVERED: "Entregue",
    READY_FOR_PICKUP: "Pronto para retirada",
    PICKED_UP: "Retirado",
    CANCELLED: "Cancelado",
} satisfies Record<OrderStatus, string>;

export const paymentStatusLabels = {
    PENDING: "Pagamento pendente",
    PAID: "Pago",
    FAILED: "Pagamento falhou",
    EXPIRED: "Pagamento expirado",
    REFUND_PENDING: "Reembolso pendente",
    REFUNDED: "Reembolsado",
} satisfies Record<PaymentStatus, string>;

export const cancellationRequestStatusLabels = {
    PENDING: "Aguardando decisão",
    APPROVED: "Aprovada",
    REJECTED: "Rejeitada",
} satisfies Record<CancellationRequestStatus, string>;

export function getOrderPaymentStatusLabel(order: {
    status: OrderStatus;
    paymentStatus: PaymentStatus;
}): string {
    if (order.status === "CANCELLED" && order.paymentStatus === "PENDING") {
        return "Não realizado";
    }

    return paymentStatusLabels[order.paymentStatus];
}
