import { parseDecimalToInteger } from "@/utils/parse-decimal-to-integer";

export function parsePriceToCents(value: string): number {
    return parseDecimalToInteger(value, 2);
}
