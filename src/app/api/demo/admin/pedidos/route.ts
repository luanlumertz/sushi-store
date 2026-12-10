import { getDemoAdminOrdersState } from "@/services/orders/admin-order";
import { parseOrderSearchParams } from "@/utils/search-params/parse-order-search-params";

const headers = {
    "Cache-Control": "private, no-store",
};

export async function GET(request: Request) {
    try {
        const filters = parseOrderSearchParams(new URL(request.url).searchParams);
        if (!filters.success) {
            return Response.json(
                { message: "Não foi possível aplicar os filtros informados." },
                { status: 400, headers },
            );
        }
        const state = await getDemoAdminOrdersState(filters.data);

        if (!state) {
            return Response.json(
                { message: "Sessão Demo não encontrada ou expirada." },
                { status: 404, headers },
            );
        }

        return Response.json(state, { headers });
    } catch (error) {
        console.error("Erro ao consultar a listagem de pedidos Demo:", error);

        return Response.json(
            { message: "Não foi possível consultar os pedidos." },
            { status: 500, headers },
        );
    }
}
