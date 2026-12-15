import z from "zod";
import { getDemoOrderAccess } from "@/services/access/demo-order-access";
import { getCustomerOrders } from "@/services/orders/customer-orders";
import { getLinkableDemoOrders } from "@/services/orders/order-linking";
import { parseOrderSearchParams } from "@/utils/search-params/parse-order-search-params";

const querySchema = z.object({ contextId: z.uuid(), userId: z.uuid() });
const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
    const params = new URL(request.url).searchParams;
    const query = querySchema.safeParse(Object.fromEntries(params));
    const filters = parseOrderSearchParams(params);

    if (!query.success || !filters.success) {
        return Response.json({ message: "Consulta inválida." }, { status: 400, headers });
    }

    try {
        const { contextId, userId } = query.data;
        const access = await getDemoOrderAccess(contextId);

        if (!access || access.userId !== userId) {
            return Response.json(
                { message: "Conta não encontrada nesta demonstração." },
                { status: 404, headers },
            );
        }

        const [orders, linkableOrders] = await Promise.all([
            getCustomerOrders("DEMO", contextId, userId, filters.data),
            getLinkableDemoOrders(contextId, userId),
        ]);

        return Response.json(
            {
                contextId,
                orders: [...orders, ...linkableOrders].map((order) => ({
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
        console.error("Erro ao consultar histórico da conta Demo:", error);
        return Response.json(
            { message: "Não foi possível consultar os pedidos." },
            { status: 500, headers },
        );
    }
}
