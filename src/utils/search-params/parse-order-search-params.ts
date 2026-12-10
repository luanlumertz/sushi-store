import { adminOrderFiltersSchema, type AdminOrderFilters } from "@/schemas/order";

type SearchParams = Record<string, string | string[] | undefined>;

export function parseOrderSearchParams(params: SearchParams | URLSearchParams) {
    function read(name: string) {
        if (!(params instanceof URLSearchParams)) return params[name];
        const values = params.getAll(name);
        return values.length > 1 ? values : values[0];
    }

    return adminOrderFiltersSchema.safeParse({
        status: read("status") || undefined,
        dateFrom: read("dateFrom") || undefined,
        dateTo: read("dateTo") || undefined,
    });
}

export function getOrderFiltersQuery(filters: AdminOrderFilters): string {
    const params = new URLSearchParams();
    if (filters.status) params.set("status", filters.status);
    if (filters.dateFrom) params.set("dateFrom", filters.dateFrom);
    if (filters.dateTo) params.set("dateTo", filters.dateTo);
    return params.toString();
}
