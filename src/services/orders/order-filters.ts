import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { orderFiltersSchema, type OrderFilterValues } from "@/schemas/order";

export function buildOrderFiltersWhere(
    input: OrderFilterValues,
    { searchByCustomerName = false } = {},
): Prisma.OrderWhereInput {
    const filters = orderFiltersSchema.parse(input);
    // Preserva % e _ como caracteres literais na busca do PostgreSQL.
    const search = filters.search?.replace(/[\\%_]/g, "\\$&");
    const from = filters.dateFrom ? new Date(`${filters.dateFrom}T00:00:00-03:00`) : undefined;
    const until = filters.dateTo ? new Date(`${filters.dateTo}T00:00:00-03:00`) : undefined;

    // Inclui todo o dia final, usando o início do dia seguinte como limite exclusivo.
    if (until) until.setUTCDate(until.getUTCDate() + 1);

    const matches: Prisma.OrderWhereInput[] = [];
    if (search) {
        matches.push({
            id: { startsWith: search.replace(/^#\s*(?=[\da-f])/i, ""), mode: "insensitive" },
        });
        if (searchByCustomerName)
            matches.push({ customerName: { contains: search, mode: "insensitive" } });
    }

    return {
        status: filters.status,
        fulfillmentType: filters.fulfillmentType,
        totalInCents: { gte: filters.minPriceInCents, lte: filters.maxPriceInCents },
        createdAt: from || until ? { gte: from, lt: until } : undefined,
        OR: search ? matches : undefined,
    };
}
