"use client";

import { useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { resumeDemoRefundAction } from "@/app/actions/demo/refund";
import { Button } from "@/components/ui/button";
import type { ResumeDemoRefundInput } from "@/schemas/refund";

type Props = {
    input: ResumeDemoRefundInput;
};

export function ResumeRefundButton({ input }: Props) {
    const router = useRouter();
    const submitting = useRef(false);
    const [isPending, startTransition] = useTransition();

    function handleResume() {
        if (submitting.current) {
            return;
        }

        submitting.current = true;

        startTransition(async () => {
            try {
                const { refundStatus } = await resumeDemoRefundAction(input);

                switch (refundStatus) {
                    case "SUCCEEDED":
                        toast.success("Reembolso de teste confirmado.");
                        break;
                    case "PENDING":
                        toast.info("O reembolso ainda aguarda confirmação.");
                        break;
                    case "REQUIRES_ACTION":
                        toast.warning("O reembolso exige uma ação adicional.");
                        break;
                    case "FAILED":
                    case "CANCELED":
                        toast.warning("A tentativa de reembolso não foi concluída.");
                        break;
                }
            } catch {
                toast.error(
                    "Não foi possível retomar o reembolso. Confira os dados atualizados antes de tentar novamente.",
                );

                router.refresh();
            } finally {
                submitting.current = false;
            }
        });
    }

    return (
        <Button type="button" variant="outline" disabled={isPending} onClick={handleResume}>
            {isPending ? "Processando..." : "Retomar reembolso"}
        </Button>
    );
}
