"use client";

import { RefundActionButton } from "@/components/demo/admin/refund-action-button";
import type { ResumeDemoRefundInput } from "@/schemas/refund";

export function ResumeRefundButton({ input }: { input: ResumeDemoRefundInput }) {
    return <RefundActionButton input={input} operation="resume" />;
}
