import Link from "next/link";
import { getOrderPaymentStatusLabel, orderStatusLabels } from "@/data/order-status-labels";
import type { AdminDashboardOrder } from "@/schemas/admin-dashboard";
import { formatDateTime } from "@/utils/format-date-time";
import { formatCurrency } from "@/utils/format-currency";

type Row = Omit<AdminDashboardOrder, "createdAt"> & { createdAt: string | Date };

export function AdminOrderRows({ orders, basePath }: { orders: Row[]; basePath: string }) {
    return (
        <div>
            <div
                aria-hidden="true"
                className="mb-3 hidden grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-4 rounded-md bg-muted px-4 py-2 text-xs font-medium text-muted-foreground md:grid"
            >
                <span>Pedido / Cliente</span>
                <span>Status</span>
                <span>Pagamento</span>
                <span className="w-24 text-right">Total</span>
            </div>
            <ul className="space-y-3">
                {orders.map((order) => {
                    const createdAt = new Date(order.createdAt);

                    return (
                        <li key={order.id}>
                            <Link
                                href={`${basePath}/${order.id}`}
                                className="grid gap-2 rounded-lg bg-muted/55 px-4 py-3.5 text-sm transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] md:items-start md:gap-4"
                            >
                                <div className="min-w-0">
                                    <p className="wrap-break-word font-semibold">
                                        <span title={order.id}>
                                            #{order.id.slice(0, 8).toUpperCase()}
                                        </span>
                                        {" · "}
                                        {order.customerName}
                                    </p>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        <time dateTime={createdAt.toISOString()}>
                                            {formatDateTime(createdAt)}
                                        </time>
                                        {" · "}
                                        {order.fulfillmentType === "DELIVERY"
                                            ? "Entrega"
                                            : "Retirada"}
                                    </p>
                                </div>
                                <p className="wrap-break-word text-muted-foreground">
                                    <span className="md:sr-only">Status: </span>
                                    {orderStatusLabels[order.status]}
                                </p>
                                <p className="wrap-break-word text-muted-foreground">
                                    <span className="md:sr-only">Pagamento: </span>
                                    {getOrderPaymentStatusLabel(order)}
                                </p>
                                <p className="font-medium tabular-nums md:w-24 md:text-right">
                                    <span className="md:sr-only">Total: </span>
                                    {formatCurrency(order.totalInCents)}
                                </p>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
