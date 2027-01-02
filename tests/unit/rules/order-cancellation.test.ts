import { assert, describe, test } from "vitest";
import { canCancelUnpaidOrder, canRequestPaidOrderCancellation } from "@/rules/order-cancellation";

describe("Cancelamento direto", () => {
    test.each(["PENDING", "FAILED", "EXPIRED"] as const)(
        "permite cancelar um pedido que aguarda pagamento com o financeiro em %s",
        (paymentStatus) => {
            assert.isTrue(canCancelUnpaidOrder({ status: "AWAITING_PAYMENT", paymentStatus }));
        },
    );

    test.each([
        ["AWAITING_PAYMENT", "PAID"],
        ["AWAITING_PAYMENT", "REFUND_PENDING"],
        ["AWAITING_PAYMENT", "REFUNDED"],
        ["RECEIVED", "PENDING"],
        ["CANCELLED", "PENDING"],
    ] as const)(
        "bloqueia o cancelamento direto em %s com pagamento %s",
        (status, paymentStatus) => {
            assert.isFalse(canCancelUnpaidOrder({ status, paymentStatus }));
        },
    );
});

describe("Solicitação de cancelamento após o pagamento", () => {
    test("permite solicitar o cancelamento de um pedido pago e recebido", () => {
        assert.isTrue(
            canRequestPaidOrderCancellation({
                status: "RECEIVED",
                paymentStatus: "PAID",
                hasPendingCancellationRequest: false,
            }),
        );
    });

    test("bloqueia uma nova solicitação enquanto a anterior estiver pendente", () => {
        assert.isFalse(
            canRequestPaidOrderCancellation({
                status: "RECEIVED",
                paymentStatus: "PAID",
                hasPendingCancellationRequest: true,
            }),
        );
    });

    test.each(["PENDING", "REFUND_PENDING", "REFUNDED"] as const)(
        "bloqueia a solicitação quando o pagamento está em %s",
        (paymentStatus) => {
            assert.isFalse(
                canRequestPaidOrderCancellation({
                    status: "RECEIVED",
                    paymentStatus,
                    hasPendingCancellationRequest: false,
                }),
            );
        },
    );

    test.each([
        "PREPARING",
        "OUT_FOR_DELIVERY",
        "READY_FOR_PICKUP",
        "DELIVERED",
        "PICKED_UP",
        "CANCELLED",
    ] as const)("bloqueia a solicitação para pedidos pagos em %s", (status) => {
        assert.isFalse(
            canRequestPaidOrderCancellation({
                status,
                paymentStatus: "PAID",
                hasPendingCancellationRequest: false,
            }),
        );
    });
});
