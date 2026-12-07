import { getStoreAdminOrdersState } from "@/services/admin-order";

export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
    try {
        const state = await getStoreAdminOrdersState();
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
