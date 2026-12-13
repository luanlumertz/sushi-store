import { activeOrdersQuerySchema } from "@/schemas/order";
import { getDemoActiveOrders } from "@/services/orders/customer-orders";
import { parseOrderSearchParams } from "@/utils/search-params/parse-order-search-params";

export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
    const params = new URL(request.url).searchParams;
    if (params.getAll("contextId").length !== 1 || params.getAll("userId").length > 1) {
        return Response.json({ message: "Consulta inválida." }, { status: 400, headers });
    }
    const query = activeOrdersQuerySchema.safeParse({
        contextId: params.get("contextId") ?? undefined,
        userId: params.get("userId") ?? undefined,
    });
    const filters = parseOrderSearchParams(params);
    if (!query.success || !filters.success)
        return Response.json({ message: "Consulta inválida." }, { status: 400, headers });

    try {
        const orders = await getDemoActiveOrders(
            query.data.contextId,
            query.data.userId,
            filters.data,
        );
        if (orders === null) {
            return Response.json(
                { message: "A conta ou a demonstração mudou ou expirou." },
                { status: 404, headers },
            );
        }
        return Response.json(
            {
                contextId: query.data.contextId,
                orders: orders.map((order) => ({
                    id: order.id,
                    status: order.status,
                    paymentStatus: order.paymentStatus,
                    version: order.version,
                    updatedAt: order.updatedAt.toISOString(),
                })),
            },
            { headers },
        );
    } catch (error) {
        console.error("Erro ao consultar os pedidos ativos da Demo:", error);
        return Response.json(
            { message: "Não foi possível consultar os pedidos ativos." },
            { status: 500, headers },
        );
    }
}
