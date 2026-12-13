import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { AdminOrderDetails } from "@/components/admin/orders/order-details";
import { getDemoAdminOrderById } from "@/services/orders/admin-order";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { getNextOrderStatus } from "@/rules/order-transitions";
import { AdvanceOrderButton } from "@/components/admin/orders/advance-order-button";
import { Button } from "@/components/ui/button";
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
                pendingRequest && (
                    <div className="space-y-3">
                        {isManual ? (
                            <>
                                <p className="text-sm text-muted-foreground">
                                    Aprovar cancela o pedido e solicita o reembolso de teste de{" "}
                                    {formatCurrency(order.totalInCents)}.
                                </p>
                                <div className="grid gap-3">
                                    <Button asChild>
                                        <Link
                                            href={`/demo/admin/cancelamentos/${order.id}?solicitacao=${pendingRequest.id}`}
                                        >
                                            Analisar solicitação
                                        </Link>
                                    </Button>
                                    <Button asChild variant="outline">
                                        <Link
                                            href={`/demo/admin/cancelamentos/${order.id}?solicitacao=${pendingRequest.id}&decisao=recusar`}
                                        >
                                            Recusar solicitação
                                        </Link>
                                    </Button>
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
