import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CartReview } from "@/components/checkout/cart-review";
import { getOrderPaymentStatusLabel, orderStatusLabels } from "@/data/order-status";
import { formatCurrency } from "@/lib/format-currency";
import { getDemoAdminOrderById } from "@/services/admin-order";
import {
    orderDeliveryAddressSnapshotSchema,
    orderStoreLocationSnapshotSchema,
} from "@/schemas/order";
import { GeoapifyAttribution } from "@/components/geoapify-attribution";
import { getCurrentDemoSession } from "@/lib/demo-session-cookie";
import { getNextOrderStatus } from "@/lib/order-transitions";
import { AdvanceOrderButton } from "@/components/demo/admin/advance-order-button";
import { OrderTrackingRefresh } from "@/components/demo/order-tracking-refresh";
import { RejectCancellationRequestButton } from "@/components/demo/admin/reject-cancellation-request-button";
import { CancellationRequestHistory } from "@/components/demo/cancellation-request-history";
import { ApproveCancellationRequestButton } from "@/components/demo/admin/approve-cancellation-request-button";

type Props = {
    params: Promise<{ orderId: string }>;
};

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
});

async function Page({ params }: Props) {
    const session = await getCurrentDemoSession();

    if (!session) {
        redirect("/");
    }

    const { orderId } = await params;
    const order = await getDemoAdminOrderById(orderId);

    if (!order) {
        notFound();
    }

    const pendingCancellationRequest =
        order.cancellationRequests.find((request) => request.status === "PENDING") ?? null;

    const hasPendingCancellationRequest = pendingCancellationRequest !== null;

    const nextStatus =
        session.simulationMode === "MANUAL" && !hasPendingCancellationRequest
            ? getNextOrderStatus(order)
            : null;

    const storeLocation = orderStoreLocationSnapshotSchema.safeParse(order.storeLocationSnapshot);

    const deliveryAddress = orderDeliveryAddressSnapshotSchema.safeParse(
        order.deliveryAddressSnapshot,
    );

    return (
        <main className="w-full max-w-4xl mx-auto px-4 py-8 space-y-6">
            <header className="space-y-2">
                <Link href="/demo/admin/pedidos" className="text-sm underline">
                    Voltar para os pedidos
                </Link>

                <h1 className="text-2xl font-semibold">Detalhes do pedido Demo</h1>

                <p className="text-sm text-muted-foreground break-all">Pedido Demo: {order.id}</p>

                <OrderTrackingRefresh
                    key={order.id}
                    endpoint={`/api/demo/admin/pedidos/${order.id}`}
                    initialState={{
                        id: order.id,
                        status: order.status,
                        paymentStatus: order.paymentStatus,
                        version: order.version,
                        updatedAt: order.updatedAt.toISOString(),
                    }}
                />
            </header>

            <section className="space-y-2">
                <h2 className="font-semibold">Dados do pedido</h2>

                <p className="wrap-break-word">Cliente: {order.customerName}</p>

                <p>Status: {orderStatusLabels[order.status]}</p>

                <p>Pagamento: {getOrderPaymentStatusLabel(order)}</p>

                <p>
                    Modalidade:{" "}
                    {order.fulfillmentType === "DELIVERY"
                        ? "Entrega"
                        : "Retirada no estabelecimento"}
                </p>
            </section>

            {pendingCancellationRequest && (
                <div className="space-y-3">
                    <p role="status" className="text-sm text-muted-foreground">
                        Solicitação de cancelamento pendente. O avanço do pedido está bloqueado até
                        a decisão.
                    </p>

                    {session.simulationMode === "MANUAL" ? (
                        <div className="flex flex-wrap gap-3">
                            <ApproveCancellationRequestButton
                                key={`approve:${pendingCancellationRequest.id}:${order.version}`}
                                input={{
                                    contextId: order.contextId,
                                    orderId: order.id,
                                    cancellationRequestId: pendingCancellationRequest.id,
                                    expectedVersion: order.version,
                                }}
                            />

                            <RejectCancellationRequestButton
                                key={`reject:${pendingCancellationRequest.id}:${order.version}`}
                                input={{
                                    contextId: order.contextId,
                                    orderId: order.id,
                                    cancellationRequestId: pendingCancellationRequest.id,
                                    expectedVersion: order.version,
                                }}
                            />
                        </div>
                    ) : (
                        <p className="text-sm text-muted-foreground">
                            Pause a simulação para decidir o cancelamento manualmente.
                        </p>
                    )}
                </div>
            )}

            {nextStatus && (
                <AdvanceOrderButton
                    key={`${order.id}:${order.version}`}
                    input={{
                        contextId: order.contextId,
                        orderId: order.id,
                        expectedVersion: order.version,
                    }}
                    nextStatus={nextStatus}
                />
            )}

            <section className="space-y-4">
                <h2 className="font-semibold">Endereços</h2>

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

            <CartReview
                cart={{
                    contextId: order.contextId,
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

            <section className="space-y-3">
                <h2 className="font-semibold">Histórico do pedido</h2>

                <ol className="space-y-3">
                    {order.statusHistory.map((entry) => (
                        <li key={entry.orderVersion} className="space-y-1">
                            <p>{orderStatusLabels[entry.toStatus]}</p>

                            <time
                                dateTime={entry.createdAt.toISOString()}
                                className="text-sm text-muted-foreground"
                            >
                                {dateFormatter.format(entry.createdAt)}
                            </time>
                        </li>
                    ))}
                </ol>

                <p className="text-xs text-muted-foreground">Horários de Brasília.</p>
            </section>

            <CancellationRequestHistory
                requests={order.cancellationRequests}
                refundRecoveryInput={
                    order.status === "CANCELLED" && order.paymentStatus === "REFUND_PENDING"
                        ? {
                              contextId: order.contextId,
                              orderId: order.id,
                              expectedVersion: order.version,
                          }
                        : undefined
                }
            />
        </main>
    );
}

export default Page;
