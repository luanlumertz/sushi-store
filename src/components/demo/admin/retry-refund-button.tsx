"use client";

import { RefundActionButton } from "@/components/demo/admin/refund-action-button";
import type { RetryDemoRefundInput } from "@/schemas/refund";

export function RetryRefundButton({ input }: { input: RetryDemoRefundInput }) {
    return <RefundActionButton input={input} operation="retry" />;
}
