"use client";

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

                switch (refundStatus) {
                    case "SUCCEEDED":
                        toast.success("Cancelamento aprovado e reembolso de teste confirmado.");
                        break;
                    case "FAILED":
                    case "CANCELED":
                        toast.warning(
                            "Cancelamento aprovado, mas a tentativa de reembolso não foi concluída.",
                        );
                        break;
                    case "REQUIRES_ACTION":
                        toast.warning(
                            "Cancelamento aprovado. O reembolso exige uma ação adicional.",
                        );
                        break;
                    case "PENDING":
                        toast.info("Cancelamento aprovado. Reembolso aguardando confirmação.");
                        break;
                    default:
                        toast.info(
                            "Aprovação registrada. A confirmação do reembolso ainda não está disponível.",
                        );
                }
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
        <Button type="button" variant="destructive" disabled={isPending} onClick={handleApprove}>
            {isPending ? "Aprovando..." : "Aprovar e solicitar reembolso"}
        </Button>
    );
}
