"use client";

import { useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { retryDemoRefundAction } from "@/app/actions/demo-refund";
import { Button } from "@/components/ui/button";
import type { RetryDemoRefundInput } from "@/schemas/refund";

type Props = {
    input: RetryDemoRefundInput;
};

export function RetryRefundButton({ input }: Props) {
    const router = useRouter();
    const submitting = useRef(false);
    const [isPending, startTransition] = useTransition();

    function handleRetry() {
        if (submitting.current) {
            return;
        }

        submitting.current = true;

        startTransition(async () => {
            try {
                const { refundStatus } = await retryDemoRefundAction(input);

                switch (refundStatus) {
                    case "SUCCEEDED":
                        toast.success("Reembolso de teste confirmado.");
                        break;
                    case "PENDING":
                        toast.info("Nova tentativa registrada. Reembolso aguardando confirmação.");
                        break;
                    case "REQUIRES_ACTION":
                        toast.warning(
                            "Nova tentativa registrada. O reembolso exige uma ação adicional.",
                        );
                        break;
                    case "FAILED":
                    case "CANCELED":
                        toast.warning("A nova tentativa de reembolso não foi concluída.");
                        break;
                    default:
                        toast.info(
                            "Nova tentativa registrada. A confirmação do reembolso ainda não está disponível.",
                        );
                }
            } catch {
                toast.error(
                    "Não foi possível iniciar uma nova tentativa. Confira os dados atualizados antes de tentar novamente.",
                );

                router.refresh();
            } finally {
                submitting.current = false;
            }
        });
    }

    return (
        <Button type="button" variant="outline" disabled={isPending} onClick={handleRetry}>
            {isPending ? "Processando..." : "Nova tentativa de reembolso"}
        </Button>
    );
}
