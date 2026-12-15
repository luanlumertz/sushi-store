import { notFound } from "next/navigation";
import { BackLink } from "@/components/layout/back-navigation";
import { Footer } from "@/components/layout/footer";
import { OrderAddresses, OrderSummary } from "@/components/orders/order-details-content";
import { OrderProgress } from "@/components/orders/order-progress";
import { OrderPaymentBadge, OrderStatusBadge } from "@/components/orders/order-status-badge";
import { getStoreCustomerOrder } from "@/services/orders/customer-orders";
import { formatDateTime } from "@/utils/format-date-time";

type Props = { params: Promise<{ orderId: string }> };

export default async function Page({ params }: Props) {
    const { orderId } = await params;
    const order = await getStoreCustomerOrder(orderId);
    if (!order) notFound();

    const isPickup = order.fulfillmentType === "PICKUP";

    return (
        <>
            <main className="site-container space-y-6 py-5 md:py-12">
                <header className="space-y-2">
                    <BackLink href="/pedidos">Voltar aos pedidos</BackLink>
                    <h1 className="page-title">Pedido #{order.id.slice(0, 8)}</h1>
                    <p className="text-muted-foreground">
                        {isPickup ? "Retirada no estabelecimento" : "Entrega"} ·{" "}
                        <time dateTime={order.createdAt.toISOString()}>
                            {formatDateTime(order.createdAt)}
                        </time>
                    </p>
                </header>

                <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
                    <div className="section-card min-w-0 space-y-5">
                        <OrderStatusBadge status={order.status} />
                        <OrderProgress order={order} />
                    </div>

                    <div className="min-w-0 space-y-5">
                        <section className="section-card space-y-4">
                            <OrderPaymentBadge order={order} />
                            <h2 className="text-xl font-semibold">Resumo do pedido</h2>
                            <OrderSummary order={order} />
                        </section>
                        <OrderAddresses
                            order={order}
                            title={isPickup ? "Retire aqui" : "Onde vamos entregar"}
                            className="section-card [&>h2]:text-xl"
                        />
                        <p className="text-xs text-muted-foreground">Horários de Brasília.</p>
                    </div>
                </div>
            </main>
            <Footer />
        </>
    );
}
