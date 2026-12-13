import { adminOrderFiltersSchema, type AdminOrderFilters } from "@/schemas/order";
import { parsePriceRangeParams, formatPriceParam } from "@/utils/search-params/price-range-params";

type SearchParams = Record<string, string | string[] | undefined>;

export function parseOrderSearchParams(params: SearchParams | URLSearchParams) {
    function read(name: string) {
        if (!(params instanceof URLSearchParams)) return params[name];
        const values = params.getAll(name);
        return values.length > 1 ? values : values[0];
    }

    return adminOrderFiltersSchema.safeParse({
        search: read("search") || undefined,
        status: read("status") || undefined,
        fulfillmentType: read("fulfillmentType") || undefined,
        dateFrom: read("dateFrom") || undefined,
        dateTo: read("dateTo") || undefined,
        ...parsePriceRangeParams(read("minPrice"), read("maxPrice")),
    });
}

export function getOrderFiltersQuery(filters: AdminOrderFilters): string {
    const params = new URLSearchParams();
    if (filters.search) params.set("search", filters.search);
    if (filters.status) params.set("status", filters.status);
    if (filters.fulfillmentType) params.set("fulfillmentType", filters.fulfillmentType);
    if (filters.dateFrom) params.set("dateFrom", filters.dateFrom);
    if (filters.dateTo) params.set("dateTo", filters.dateTo);
    if (filters.minPriceInCents !== undefined) {
        params.set("minPrice", formatPriceParam(filters.minPriceInCents));
    }
    if (filters.maxPriceInCents !== undefined) {
        params.set("maxPrice", formatPriceParam(filters.maxPriceInCents));
    }
    return params.toString();
}
