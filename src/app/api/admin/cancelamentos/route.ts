import { parseCancellationSearchParams } from "@/utils/search-params/parse-cancellation-search-params";
import { getStoreAdminCancellationRequestsState } from "@/services/orders/cancellations/admin-cancellation";

export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
    try {
        const filters = parseCancellationSearchParams(new URL(request.url).searchParams);
        if (!filters.success)
            return Response.json(
                { message: "Filtro de solicitação inválido." },
                { status: 400, headers },
            );
        const state = await getStoreAdminCancellationRequestsState(filters.data);
        if (!state)
            return Response.json(
                { message: "Acesso administrativo necessário." },
                { status: 401, headers },
            );
        return Response.json(state, { headers });
    } catch (error) {
        console.error("Erro ao consultar solicitações de cancelamento da Loja:", error);
        return Response.json(
            { message: "Não foi possível consultar as solicitações." },
            { status: 500, headers },
        );
    }
}
