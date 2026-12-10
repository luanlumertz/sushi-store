import { getCurrentStoreAdmin } from "@/lib/auth/store-admin-session";
import { getStoreAdminOrderState } from "@/services/orders/admin-order";

export const runtime = "nodejs";
type Context = { params: Promise<{ orderId: string }> };
const headers = { "Cache-Control": "private, no-store" };

export async function GET(_request: Request, { params }: Context) {
    try {
        const admin = await getCurrentStoreAdmin();
        if (!admin)
            return Response.json(
                { message: "Acesso administrativo necessário." },
                { status: 401, headers },
            );
        const { orderId } = await params;
        const state = await getStoreAdminOrderState(orderId);
        if (!state)
            return Response.json({ message: "Pedido não encontrado." }, { status: 404, headers });
        return Response.json(state, { headers });
    } catch (error) {
        console.error("Erro ao consultar pedido da Loja:", error);
        return Response.json(
            { message: "Não foi possível consultar o pedido." },
            { status: 500, headers },
        );
    }
}
