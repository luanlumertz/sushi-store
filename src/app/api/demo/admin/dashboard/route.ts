import { getDemoAdminDashboard } from "@/services/orders/admin-dashboard";

export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
    try {
        const state = await getDemoAdminDashboard();
        if (!state) {
            return Response.json(
                { message: "Sessão Demo não encontrada ou expirada." },
                { status: 404, headers },
            );
        }
        return Response.json(state, { headers });
    } catch (error) {
        console.error("Erro ao consultar o dashboard da Demo:", error);
        return Response.json(
            { message: "Não foi possível consultar os indicadores." },
            { status: 500, headers },
        );
    }
}
