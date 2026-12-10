import {
    adminCancellationFiltersSchema,
    type AdminCancellationFilters,
} from "@/schemas/admin-cancellation";

type SearchParams = Record<string, string | string[] | undefined>;

export function parseCancellationSearchParams(params: SearchParams | URLSearchParams) {
    let status: string | string[] | undefined;
    if (params instanceof URLSearchParams) {
        const values = params.getAll("status");
        status = values.length > 1 ? values : values[0];
    } else {
        status = params.status;
    }
    return adminCancellationFiltersSchema.safeParse({ status: status || undefined });
}

export function getCancellationFiltersQuery(filters: AdminCancellationFilters): string {
    return filters.status ? new URLSearchParams({ status: filters.status }).toString() : "";
}
