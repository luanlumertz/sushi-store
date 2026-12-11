"use client";

import { useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { resumeDemoRefundAction, retryDemoRefundAction } from "@/app/actions/demo/refund";
import { Button } from "@/components/ui/button";
import { showRefundFeedback } from "@/components/demo/admin/refund-feedback";
import type { ResumeDemoRefundInput } from "@/schemas/refund";

type Props = { input: ResumeDemoRefundInput; operation: "resume" | "retry" };

export function RefundActionButton({ input, operation }: Props) {
    const router = useRouter();
    const submitting = useRef(false);
    const [isPending, startTransition] = useTransition();
    const action = operation === "resume" ? resumeDemoRefundAction : retryDemoRefundAction;

    function handleAction() {
        if (submitting.current) return;
        submitting.current = true;
        startTransition(async () => {
            try {
                const { refundStatus } = await action(input);
                showRefundFeedback(refundStatus, operation);
            } catch {
                toast.error(
                    operation === "resume"
                        ? "Não foi possível retomar o reembolso. Confira os dados atualizados antes de tentar novamente."
                        : "Não foi possível iniciar uma nova tentativa. Confira os dados atualizados antes de tentar novamente.",
                );
                router.refresh();
            } finally {
                submitting.current = false;
            }
        });
    }

    return (
        <Button
            type="button"
            variant="outline"
            className="h-auto min-h-11.5 whitespace-normal"
            disabled={isPending}
            onClick={handleAction}
        >
            {isPending
                ? "Processando..."
                : operation === "resume"
                  ? "Retomar reembolso"
                  : "Nova tentativa de reembolso"}
        </Button>
    );
}
