import { StatusBadge } from "@/components/ui/status-badge";
import { refundStatusLabels } from "@/data/order-status-labels";
import type { RefundStatus } from "@/generated/prisma/client";

export function RefundStatusBadge({ status }: { status: RefundStatus }) {
    const variant =
        status === "SUCCEEDED"
            ? "success"
            : status === "FAILED" || status === "CANCELED"
              ? "destructive"
              : "warning";

    return (
        <StatusBadge variant={variant} className="px-3 py-1.5 text-xs">
            {refundStatusLabels[status]}
        </StatusBadge>
    );
}
