import { notFound, redirect } from "next/navigation";
import { AdminOrderDetails } from "@/components/admin/orders/order-details";
import { getDemoAdminOrderById } from "@/services/orders/admin-order";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { getNextOrderStatus } from "@/rules/order-transitions";
import { AdvanceOrderButton } from "@/components/admin/orders/advance-order-button";
import { RejectCancellationRequestButton } from "@/components/demo/admin/reject-cancellation-request-button";
import { ApproveCancellationRequestButton } from "@/components/demo/admin/approve-cancellation-request-button";
import { CancellationRequestHistory } from "@/components/demo/orders/cancellation-request-history";
import { formatCurrency } from "@/utils/format-currency";

type Props = { params: Promise<{ orderId: string }> };

export default async function Page({ params }: Props) {
    const session = await getCurrentDemoSession();
    if (!session) redirect("/");

    const { orderId } = await params;
    const order = await getDemoAdminOrderById(orderId);
    if (!order) notFound();

    const pendingRequest = order.cancellationRequests.find(
        (request) => request.status === "PENDING",
    );
    const isManual = session.simulationMode === "MANUAL";
    const nextStatus = isManual && !pendingRequest ? getNextOrderStatus(order) : null;
    const input = {
        contextId: order.contextId,
        orderId: order.id,
        expectedVersion: order.version,
    };
    const decisionInput = pendingRequest && { ...input, cancellationRequestId: pendingRequest.id };
    const canRecoverRefund =
        order.status === "CANCELLED" && order.paymentStatus === "REFUND_PENDING";

    return (
        <AdminOrderDetails
            mode="DEMO"
            order={order}
            advanceAction={
                nextStatus && (
                    <AdvanceOrderButton
                        mode="DEMO"
                        key={`${order.id}:${order.version}`}
                        input={input}
                        nextStatus={nextStatus}
                    />
                )
            }
            pendingCancellation={
                decisionInput && (
                    <div className="space-y-3">
                        {isManual ? (
                            <>
                                <p className="text-sm text-muted-foreground">
                                    Aprovar cancela o pedido e solicita o reembolso de teste de{" "}
                                    {formatCurrency(order.totalInCents)}.
                                </p>
                                <div className="grid gap-3">
                                    <ApproveCancellationRequestButton
                                        key={`approve:${decisionInput.cancellationRequestId}:${order.version}`}
                                        input={decisionInput}
                                    />
                                    <RejectCancellationRequestButton
                                        key={`reject:${decisionInput.cancellationRequestId}:${order.version}`}
                                        input={decisionInput}
                                    />
                                </div>
                            </>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                Pause a simulação para decidir o cancelamento manualmente.
                            </p>
                        )}
                    </div>
                )
            }
            cancellationHistory={
                <CancellationRequestHistory
                    className="section-card"
                    showRefundBadges
                    requests={order.cancellationRequests}
                    refundRecoveryInput={canRecoverRefund ? input : undefined}
                />
            }
        />
    );
}
