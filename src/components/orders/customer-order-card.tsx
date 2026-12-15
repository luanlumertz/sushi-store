import Link from "next/link";
import { Button } from "@/components/ui/button";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { getOrderPaymentStatusLabel } from "@/data/order-status-labels";
import { activeOrderStatuses } from "@/rules/order-status";
import type { CustomerOrderListItem } from "@/services/orders/customer-orders";
import { formatCurrency } from "@/utils/format-currency";
import { formatDateTime } from "@/utils/format-date-time";

export function isActiveCustomerOrder(order: CustomerOrderListItem) {
    return activeOrderStatuses.some((status) => status === order.status);
}

export function CustomerOrderCard({
    order,
    ordersPath = "/demo/pedidos",
}: {
    order: CustomerOrderListItem;
    ordersPath?: "/demo/pedidos" | "/pedidos";
}) {
    const active = isActiveCustomerOrder(order);

    return (
        <li className="section-card flex min-w-0 flex-col items-start gap-3">
            <OrderStatusBadge status={order.status} />
            <h3 className="text-xl font-semibold wrap-break-word">
                Pedido #{order.id.slice(0, 8)}
            </h3>
            <p className="wrap-break-word text-muted-foreground">
                {order.restaurantName} ·{" "}
                {order.fulfillmentType === "DELIVERY" ? "Entrega" : "Retirada"}
            </p>
            <time
                dateTime={order.createdAt.toISOString()}
                className="block text-sm text-muted-foreground"
            >
                {formatDateTime(order.createdAt)}
            </time>
            <p className="tabular-nums">
                <strong>{formatCurrency(order.totalInCents)}</strong>{" "}
                <span className="text-muted-foreground">· {getOrderPaymentStatusLabel(order)}</span>
            </p>
            <Button asChild variant={active ? "default" : "outline"} className="mt-auto w-full">
                <Link href={`${ordersPath}/${order.id}`}>
                    {ordersPath === "/demo/pedidos" && order.status === "AWAITING_PAYMENT"
                        ? "Continuar para pagamento"
                        : active
                          ? "Acompanhar pedido"
                          : "Ver detalhes"}
                </Link>
            </Button>
        </li>
    );
}
