"use client";

import { toast } from "sonner";
import type { RefundStatus } from "@/generated/prisma/enums";

const messages = {
    approve: {
        succeeded: "Cancelamento aprovado e reembolso de teste confirmado.",
        pending: "Cancelamento aprovado. Reembolso aguardando confirmação.",
        requiresAction: "Cancelamento aprovado. O reembolso exige uma ação adicional.",
        failed: "Cancelamento aprovado, mas a tentativa de reembolso não foi concluída.",
        unknown: "Aprovação registrada. A confirmação do reembolso ainda não está disponível.",
    },
    resume: {
        succeeded: "Reembolso de teste confirmado.",
        pending: "O reembolso ainda aguarda confirmação.",
        requiresAction: "O reembolso exige uma ação adicional.",
        failed: "A tentativa de reembolso não foi concluída.",
        unknown: null,
    },
    retry: {
        succeeded: "Reembolso de teste confirmado.",
        pending: "Nova tentativa registrada. Reembolso aguardando confirmação.",
        requiresAction: "Nova tentativa registrada. O reembolso exige uma ação adicional.",
        failed: "A nova tentativa de reembolso não foi concluída.",
        unknown: "Nova tentativa registrada. A confirmação do reembolso ainda não está disponível.",
    },
} as const;

export function showRefundFeedback(status: RefundStatus | null, operation: keyof typeof messages) {
    const text = messages[operation];
    switch (status) {
        case "SUCCEEDED":
            toast.success(text.succeeded);
            break;
        case "PENDING":
            toast.info(text.pending);
            break;
        case "REQUIRES_ACTION":
            toast.warning(text.requiresAction);
            break;
        case "FAILED":
        case "CANCELED":
            toast.warning(text.failed);
            break;
        default:
            if (text.unknown) toast.info(text.unknown);
    }
}
