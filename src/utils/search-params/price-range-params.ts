import { parsePriceToCents } from "@/utils/parse-price-to-cents";

type SearchParam = string | string[] | undefined;

function parsePriceParam(value: SearchParam) {
    if (typeof value !== "string") return value;
    return value.trim() ? parsePriceToCents(value) : undefined;
}

export function parsePriceRangeParams(minPrice: SearchParam, maxPrice: SearchParam) {
    return {
        minPriceInCents: parsePriceParam(minPrice),
        maxPriceInCents: parsePriceParam(maxPrice),
    };
}

export function formatPriceParam(valueInCents: number): string {
    return (valueInCents / 100).toFixed(2).replace(".", ",");
}
