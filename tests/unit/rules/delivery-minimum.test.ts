import { assert, describe, test } from "vitest";
import {
    assertDeliveryMinimum,
    DeliveryMinimumError,
    getDeliveryMinimumMessage,
} from "@/rules/delivery-minimum";

const minimumInCents = 2000;

describe("Pedido mínimo para entrega", () => {
    test("rejeita um subtotal um centavo abaixo do mínimo e informa quanto falta", () => {
        const subtotalInCents = 1999;
        const missingAmount = /Adicione mais R\$\s+0,01 ao carrinho para pedir entrega\./;

        assert.match(
            getDeliveryMinimumMessage(subtotalInCents, minimumInCents) ?? "",
            missingAmount,
        );
        assert.throws(
            () => assertDeliveryMinimum(subtotalInCents, minimumInCents),
            DeliveryMinimumError,
            missingAmount,
        );
    });

    test.each([2000, 2001])("aceita a entrega com subtotal de %i centavos", (subtotalInCents) => {
        assert.isNull(getDeliveryMinimumMessage(subtotalInCents, minimumInCents));
        assert.doesNotThrow(() => assertDeliveryMinimum(subtotalInCents, minimumInCents));
    });
});
