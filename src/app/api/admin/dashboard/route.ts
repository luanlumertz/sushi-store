import { getStoreAdminDashboard } from "@/services/orders/admin-dashboard";

export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
    try {
        const state = await getStoreAdminDashboard();
        if (!state) {
            return Response.json(
                { message: "Acesso administrativo necessário." },
                { status: 401, headers },
            );
        }
        return Response.json(state, { headers });
    } catch (error) {
        console.error("Erro ao consultar o dashboard da Loja:", error);
        return Response.json(
            { message: "Não foi possível consultar os indicadores." },
            { status: 500, headers },
        );
    }
}
