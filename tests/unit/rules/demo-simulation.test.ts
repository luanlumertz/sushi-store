import { assert, describe, test } from "vitest";
import { getNextDemoOrderAdvanceAt } from "@/rules/demo-simulation";

const now = new Date("2026-12-31T12:00:00.000Z");
const paidOrder = {
    fulfillmentType: "DELIVERY",
    status: "RECEIVED",
    paymentStatus: "PAID",
    simulationMode: "AUTOMATIC",
    hasPendingCancellationRequest: false,
} as const;

describe("Agendamento da simulação automática de pedidos", () => {
    test.each([
        ["DELIVERY", "RECEIVED", 60],
        ["DELIVERY", "PREPARING", 40],
        ["DELIVERY", "OUT_FOR_DELIVERY", 20],
        ["PICKUP", "RECEIVED", 60],
        ["PICKUP", "PREPARING", 40],
        ["PICKUP", "READY_FOR_PICKUP", 20],
    ] as const)(
        "agenda o próximo avanço de %s em %s após %i segundos",
        (fulfillmentType, status, delayInSeconds) => {
            const advanceAt = getNextDemoOrderAdvanceAt(
                { ...paidOrder, fulfillmentType, status },
                now,
            );

            assert.deepEqual(advanceAt, new Date(now.getTime() + delayInSeconds * 1000));
        },
    );

    test("mantém o pedido parado no modo manual", () => {
        assert.isNull(getNextDemoOrderAdvanceAt({ ...paidOrder, simulationMode: "MANUAL" }, now));
    });

    test("mantém o pedido parado enquanto houver uma solicitação de cancelamento pendente", () => {
        assert.isNull(
            getNextDemoOrderAdvanceAt({ ...paidOrder, hasPendingCancellationRequest: true }, now),
        );
    });

    test("mantém o pedido parado enquanto o pagamento estiver pendente", () => {
        assert.isNull(getNextDemoOrderAdvanceAt({ ...paidOrder, paymentStatus: "PENDING" }, now));
    });
});
