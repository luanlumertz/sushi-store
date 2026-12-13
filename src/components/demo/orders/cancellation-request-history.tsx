import type { ComponentProps } from "react";
import { CancellationRequestHistory as SharedCancellationRequestHistory } from "@/components/orders/cancellation-request-history";
import type { ResumeDemoRefundInput } from "@/schemas/refund";
import { ResumeRefundButton } from "@/components/demo/admin/resume-refund-button";
import { RetryRefundButton } from "@/components/demo/admin/retry-refund-button";

type Props = {
    requests: ComponentProps<typeof SharedCancellationRequestHistory>["requests"];
    refundRecoveryInput?: Omit<ResumeDemoRefundInput, "refundId">;
    className?: string;
    showRefundBadges?: boolean;
    orderPath?: string;
};

export function CancellationRequestHistory({
    requests,
    refundRecoveryInput,
    className,
    showRefundBadges,
    orderPath,
}: Props) {
    return (
        <SharedCancellationRequestHistory
            requests={requests}
            className={className}
            showRefundBadges={showRefundBadges}
            orderPath={orderPath}
            refundsTitle="Reembolsos de teste"
            renderRefundActions={
                refundRecoveryInput
                    ? (request, refund) => (
                          <>
                              {["PENDING", "REQUIRES_ACTION"].includes(refund.status) && (
                                  <ResumeRefundButton
                                      key={
                                          "resume:" +
                                          refund.id +
                                          ":" +
                                          refundRecoveryInput.expectedVersion
                                      }
                                      input={{ ...refundRecoveryInput, refundId: refund.id }}
                                  />
                              )}
                              {request.status === "APPROVED" &&
                                  refund.id === request.refunds[0]?.id &&
                                  request.refunds.every((attempt) =>
                                      ["FAILED", "CANCELED"].includes(attempt.status),
                                  ) && (
                                      <RetryRefundButton
                                          key={
                                              "retry:" +
                                              refund.id +
                                              ":" +
                                              refundRecoveryInput.expectedVersion
                                          }
                                          input={{ ...refundRecoveryInput, refundId: refund.id }}
                                      />
                                  )}
                          </>
                      )
                    : undefined
            }
        />
    );
}
