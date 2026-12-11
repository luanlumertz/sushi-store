import { notFound } from "next/navigation";
import { AdminOrderDetails } from "@/components/admin/orders/order-details";
import { requireStoreAdmin } from "@/lib/auth/store-admin-session";
import { getStoreAdminOrderById } from "@/services/orders/admin-order";
import { AdvanceOrderButton } from "@/components/admin/orders/advance-order-button";
import { getNextOrderStatus } from "@/rules/order-transitions";

type Props = { params: Promise<{ orderId: string }> };

export default async function Page({ params }: Props) {
    await requireStoreAdmin();
    const { orderId } = await params;
    const order = await getStoreAdminOrderById(orderId);
    if (!order) notFound();

    const hasPendingCancellationRequest = order.cancellationRequests.some(
        (request) => request.status === "PENDING",
    );
    const nextStatus = hasPendingCancellationRequest ? null : getNextOrderStatus(order);

    return (
        <AdminOrderDetails
            mode="STORE"
            order={order}
            pendingCancellation={
                hasPendingCancellationRequest && (
                    <p role="status" className="text-sm text-muted-foreground">
                        A solicitação continua em análise. Consulte o histórico abaixo para
                        acompanhar a decisão e o reembolso.
                    </p>
                )
            }
            advanceAction={
                nextStatus && (
                    <AdvanceOrderButton
                        key={`${order.id}:${order.version}`}
                        mode="STORE"
                        input={{
                            contextId: order.contextId,
                            orderId: order.id,
                            expectedVersion: order.version,
                        }}
                        nextStatus={nextStatus}
                    />
                )
            }
        />
    );
}
