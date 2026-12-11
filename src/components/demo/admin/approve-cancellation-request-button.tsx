"use client";

import { showRefundFeedback } from "@/components/demo/admin/refund-feedback";

import { useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { approveDemoOrderCancellationRequestAction } from "@/app/actions/demo/order";
import { Button } from "@/components/ui/button";
import type { DecideDemoOrderCancellationInput } from "@/schemas/order";

type Props = {
    input: DecideDemoOrderCancellationInput;
};

export function ApproveCancellationRequestButton({ input }: Props) {
    const router = useRouter();
    const submitting = useRef(false);
    const [isPending, startTransition] = useTransition();

    function handleApprove() {
        if (submitting.current) {
            return;
        }

        submitting.current = true;

        startTransition(async () => {
            try {
                const { refundStatus } = await approveDemoOrderCancellationRequestAction(input);

                showRefundFeedback(refundStatus, "approve");
            } catch {
                toast.error(
                    "Não foi possível concluir a operação. Confira os dados atualizados do pedido.",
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
            variant="destructive"
            className="h-auto min-h-11.5 whitespace-normal"
            disabled={isPending}
            onClick={handleApprove}
        >
            {isPending ? "Aprovando..." : "Aprovar e solicitar reembolso"}
        </Button>
    );
}
