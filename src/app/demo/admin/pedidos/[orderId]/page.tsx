import { notFound, redirect } from "next/navigation";
import { AdminOrderDetails } from "@/components/admin/orders/order-details";
import { getDemoAdminOrderById } from "@/services/orders/admin-order";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { getNextOrderStatus } from "@/rules/order-transitions";
import { AdvanceOrderButton } from "@/components/admin/orders/advance-order-button";
import { RejectCancellationRequestButton } from "@/components/demo/admin/reject-cancellation-request-button";
import { ApproveCancellationRequestButton } from "@/components/demo/admin/approve-cancellation-request-button";
import { CancellationRequestHistory } from "@/components/demo/orders/cancellation-request-history";

type Props = { params: Promise<{ orderId: string }> };

export default async function Page({ params }: Props) {
    const session = await getCurrentDemoSession();
    if (!session) redirect("/");

    const { orderId } = await params;
    const order = await getDemoAdminOrderById(orderId);
    if (!order) notFound();

    const pendingCancellationRequest =
        order.cancellationRequests.find((request) => request.status === "PENDING") ?? null;
    const hasPendingCancellationRequest = pendingCancellationRequest !== null;
    const nextStatus =
        session.simulationMode === "MANUAL" && !hasPendingCancellationRequest
            ? getNextOrderStatus(order)
            : null;

    return (
        <AdminOrderDetails
            mode="DEMO"
            order={order}
            actions={
                <>
                    {pendingCancellationRequest && (
                        <div className="space-y-3">
                            <p role="status" className="text-sm text-muted-foreground">
                                Solicitação de cancelamento pendente. O avanço do pedido está
                                bloqueado até a decisão.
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
                            mode="DEMO"
                            key={`${order.id}:${order.version}`}
                            input={{
                                contextId: order.contextId,
                                orderId: order.id,
                                expectedVersion: order.version,
                            }}
                            nextStatus={nextStatus}
                        />
                    )}
                </>
            }
            cancellationHistory={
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
            }
        />
    );
}
