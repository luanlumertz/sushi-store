export function parseDecimalToInteger(value: string, decimalPlaces: 2 | 3): number {
    const input = value.trim().replace(",", ".");
    if (!/^\d+(?:\.\d+)?$/.test(input)) return NaN;

    const [integer, decimal = ""] = input.split(".");
    if (decimal.length > decimalPlaces) return NaN;

    const result = Number(integer + decimal.padEnd(decimalPlaces, "0"));
    return Number.isSafeInteger(result) ? result : NaN;
}
