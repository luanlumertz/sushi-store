import { getDemoAdminOrdersState } from "@/services/admin-order";

const headers = {
    "Cache-Control": "private, no-store",
};

export async function GET() {
    try {
        const state = await getDemoAdminOrdersState();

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
