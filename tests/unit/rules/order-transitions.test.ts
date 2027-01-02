import { assert, describe, test } from "vitest";
import { getNextOrderStatus } from "@/rules/order-transitions";

describe("Avanço de pedidos", () => {
    test.each([
        ["DELIVERY", "RECEIVED", "PREPARING"],
        ["DELIVERY", "PREPARING", "OUT_FOR_DELIVERY"],
        ["DELIVERY", "OUT_FOR_DELIVERY", "DELIVERED"],
        ["PICKUP", "RECEIVED", "PREPARING"],
        ["PICKUP", "PREPARING", "READY_FOR_PICKUP"],
        ["PICKUP", "READY_FOR_PICKUP", "PICKED_UP"],
    ] as const)(
        "avança o pedido pago (%s) de %s para %s",
        (fulfillmentType, status, nextStatus) => {
            assert.strictEqual(
                getNextOrderStatus({ fulfillmentType, status, paymentStatus: "PAID" }),
                nextStatus,
            );
        },
    );

    test.each(["PENDING", "FAILED", "EXPIRED", "REFUND_PENDING", "REFUNDED"] as const)(
        "impede o avanço com o pagamento em %s",
        (paymentStatus) => {
            assert.isNull(
                getNextOrderStatus({
                    fulfillmentType: "DELIVERY",
                    status: "RECEIVED",
                    paymentStatus,
                }),
            );
        },
    );

    test.each([
        ["DELIVERY", "DELIVERED"],
        ["PICKUP", "PICKED_UP"],
        ["DELIVERY", "CANCELLED"],
        ["PICKUP", "CANCELLED"],
        ["DELIVERY", "READY_FOR_PICKUP"],
        ["PICKUP", "OUT_FOR_DELIVERY"],
    ] as const)("impede o avanço de %s em %s", (fulfillmentType, status) => {
        assert.isNull(getNextOrderStatus({ fulfillmentType, status, paymentStatus: "PAID" }));
    });
});
