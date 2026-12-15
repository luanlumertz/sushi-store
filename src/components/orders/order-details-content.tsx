import { CartReview } from "@/components/checkout/cart-review";
import { orderStatusLabels } from "@/data/order-status-labels";
import { formatCurrency } from "@/utils/format-currency";
import { formatDateTime } from "@/utils/format-date-time";
import {
    orderDeliveryAddressSnapshotSchema,
    orderStoreLocationSnapshotSchema,
} from "@/schemas/order";
import { GeoapifyAttribution } from "@/components/geoapify-attribution";
import type { OrderDetails } from "@/services/orders/order-select";
import { cn } from "@/utils/cn";

export function OrderAddresses({
    order,
    className,
    title = "Endereços",
}: {
    order: OrderDetails;
    className?: string;
    title?: string;
}) {
    const storeLocation = orderStoreLocationSnapshotSchema.safeParse(order.storeLocationSnapshot);
    const deliveryAddress = orderDeliveryAddressSnapshotSchema.safeParse(
        order.deliveryAddressSnapshot,
    );
    return (
        <section className={cn("space-y-4", className)}>
            <h2 className="font-semibold">{title}</h2>

            <div className="space-y-1">
                <h3 className="font-medium">
                    {order.fulfillmentType === "PICKUP" ? "Local da retirada" : "Restaurante"}
                </h3>

                {storeLocation.success ? (
                    <>
                        <p className="whitespace-pre-wrap wrap-break-word">
                            {storeLocation.data.formattedAddress}
                        </p>

                        {storeLocation.data.complement && (
                            <p className="whitespace-pre-wrap wrap-break-word">
                                Complemento: {storeLocation.data.complement}
                            </p>
                        )}
                    </>
                ) : (
                    <p className="text-sm text-muted-foreground">
                        Endereço do restaurante indisponível para este pedido.
                    </p>
                )}
            </div>

            {order.fulfillmentType === "DELIVERY" && (
                <div className="space-y-1">
                    <h3 className="font-medium">Endereço de entrega</h3>

                    {deliveryAddress.success ? (
                        <>
                            <p className="whitespace-pre-wrap wrap-break-word">
                                {deliveryAddress.data.formattedAddress}
                            </p>

                            {deliveryAddress.data.address.complement && (
                                <p className="whitespace-pre-wrap wrap-break-word">
                                    Complemento: {deliveryAddress.data.address.complement}
                                </p>
                            )}
                            {deliveryAddress.data.address.withoutNumber && (
                                <>
                                    <p className="whitespace-pre-wrap wrap-break-word">
                                        Ponto de referência:{" "}
                                        {deliveryAddress.data.address.reference}
                                    </p>
                                    <a
                                        className="inline-block text-sm underline underline-offset-4 hover:text-primary"
                                        href={`https://www.openstreetmap.org/?mlat=${deliveryAddress.data.coordinates.latitude}&mlon=${deliveryAddress.data.coordinates.longitude}#map=18/${deliveryAddress.data.coordinates.latitude}/${deliveryAddress.data.coordinates.longitude}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        Ver ponto de entrega no mapa
                                    </a>
                                </>
                            )}

                            {order.deliveryDistanceInMeters !== null && (
                                <p className="text-sm text-muted-foreground">
                                    Distância da rota:{" "}
                                    {Math.ceil(order.deliveryDistanceInMeters).toLocaleString(
                                        "pt-BR",
                                    )}{" "}
                                    m
                                </p>
                            )}
                        </>
                    ) : (
                        <p className="text-sm text-muted-foreground">
                            Endereço de entrega indisponível para este pedido.
                        </p>
                    )}
                </div>
            )}

            {(storeLocation.success ||
                (order.fulfillmentType === "DELIVERY" && deliveryAddress.success)) && (
                <GeoapifyAttribution />
            )}
        </section>
    );
}

export function OrderSummary({ order }: { order: OrderDetails }) {
    return (
        <>
            <CartReview
                cart={{
                    restaurantName: order.restaurantName,
                    subtotalInCents: order.subtotalInCents,
                    items: order.items.map((item) => ({
                        productId: item.productId,
                        name: item.productName,
                        image: item.productImage,
                        unitPriceInCents: item.unitPriceInCents,
                        quantity: item.quantity,
                        notes: item.notes,
                        lineTotalInCents: item.lineTotalInCents,
                    })),
                }}
            />

            <section className="space-y-3 border-t pt-4">
                <div className="flex justify-between gap-4">
                    <span>Frete</span>
                    <span className="tabular-nums">{formatCurrency(order.deliveryFeeInCents)}</span>
                </div>

                <div className="flex justify-between gap-4 font-semibold">
                    <span>Total</span>
                    <span className="tabular-nums">{formatCurrency(order.totalInCents)}</span>
                </div>
            </section>
        </>
    );
}

export function OrderStatusHistory({
    order,
    className,
}: {
    order: OrderDetails;
    className?: string;
}) {
    return (
        <section className={cn("space-y-4", className)}>
            <h2 className="text-lg font-semibold">Histórico do pedido</h2>

            <ol className="space-y-3 border-l pl-4">
                {order.statusHistory.map((entry) => (
                    <li key={entry.orderVersion} className="space-y-1">
                        <p>{orderStatusLabels[entry.toStatus]}</p>

                        <time
                            dateTime={entry.createdAt.toISOString()}
                            className="text-sm text-muted-foreground"
                        >
                            {formatDateTime(entry.createdAt)}
                        </time>
                    </li>
                ))}
            </ol>
        </section>
    );
}
