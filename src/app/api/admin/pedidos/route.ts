import { getStoreAdminOrdersState } from "@/services/orders/admin-order";
import { parseOrderSearchParams } from "@/utils/search-params/parse-order-search-params";

export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
    try {
        const filters = parseOrderSearchParams(new URL(request.url).searchParams);
        if (!filters.success) {
            return Response.json(
                { message: "Não foi possível aplicar os filtros informados." },
                { status: 400, headers },
            );
        }
        const state = await getStoreAdminOrdersState(filters.data);
        if (!state)
            return Response.json(
                { message: "Acesso administrativo necessário." },
                { status: 401, headers },
            );
        return Response.json(state, { headers });
    } catch (error) {
        console.error("Erro ao consultar pedidos da Loja:", error);
        return Response.json(
            { message: "Não foi possível consultar os pedidos." },
            { status: 500, headers },
        );
    }
}
