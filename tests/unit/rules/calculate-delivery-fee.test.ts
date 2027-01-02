import { assert, describe, test } from "vitest";
import { calculateDeliveryFee } from "@/rules/calculate-delivery-fee";

const settings = {
    baseFeeInCents: 600,
    includedDistanceInMeters: 3000,
    extraFeePerKmInCents: 200,
    maxDistanceInMeters: 10_000,
};

describe("Cálculo do frete", () => {
    test.each([
        [0, 600],
        [2999, 600],
        [3000, 600],
        [3001, 800],
        [4000, 800],
        [4001, 1000],
        [10_000, 2000],
    ])("calcula o frete de %i m em %i centavos", (distanceInMeters, expectedFeeInCents) => {
        assert.strictEqual(calculateDeliveryFee(distanceInMeters, settings), expectedFeeInCents);
    });

    test("rejeita a entrega um metro além do alcance configurado", () => {
        assert.throws(() => calculateDeliveryFee(10_001, settings), "fora da área de entrega");
    });

    test.each([-1, Number.NaN, Number.POSITIVE_INFINITY])(
        "rejeita a distância inválida %s",
        (distance) => {
            assert.throws(() => calculateDeliveryFee(distance, settings), "Distância inválida.");
        },
    );

    test.each([
        { baseFeeInCents: -1 },
        { extraFeePerKmInCents: 1.5 },
        { maxDistanceInMeters: 0 },
        { includedDistanceInMeters: 10_001 },
    ])("rejeita a configuração de taxa ou distância inválida %j", (invalidSettings) => {
        assert.throws(
            () => calculateDeliveryFee(3000, { ...settings, ...invalidSettings }),
            "Configurações de frete inválidas.",
        );
    });

    test("aceita entrega gratuita quando não há tarifa base nem adicional", () => {
        assert.strictEqual(
            calculateDeliveryFee(4500, {
                ...settings,
                baseFeeInCents: 0,
                extraFeePerKmInCents: 0,
            }),
            0,
        );
    });

    test("rejeita um total que ultrapassa o limite de centavos representáveis", () => {
        assert.throws(
            () =>
                calculateDeliveryFee(3001, {
                    ...settings,
                    baseFeeInCents: Number.MAX_SAFE_INTEGER,
                }),
            "frete ultrapassa o limite permitido",
        );
    });
});
