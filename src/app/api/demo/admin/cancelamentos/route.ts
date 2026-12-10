import { parseCancellationSearchParams } from "@/utils/search-params/parse-cancellation-search-params";
import { getDemoAdminCancellationRequestsState } from "@/services/orders/cancellations/admin-cancellation";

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
        const state = await getDemoAdminCancellationRequestsState(filters.data);
        if (!state)
            return Response.json(
                { message: "Sessão Demo não encontrada ou expirada." },
                { status: 404, headers },
            );
        return Response.json(state, { headers });
    } catch (error) {
        console.error("Erro ao consultar solicitações de cancelamento da Demo:", error);
        return Response.json(
            { message: "Não foi possível consultar as solicitações." },
            { status: 500, headers },
        );
    }
}
