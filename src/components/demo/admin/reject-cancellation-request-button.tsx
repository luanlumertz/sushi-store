"use client";

import { useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { rejectDemoOrderCancellationRequestAction } from "@/app/actions/demo/order";
import { Button } from "@/components/ui/button";
import type { DecideDemoOrderCancellationInput } from "@/schemas/order";

type Props = {
    input: DecideDemoOrderCancellationInput;
};

export function RejectCancellationRequestButton({ input }: Props) {
    const router = useRouter();
    const submitting = useRef(false);
    const [isPending, startTransition] = useTransition();

    function handleReject() {
        if (submitting.current) {
            return;
        }

        submitting.current = true;

        startTransition(async () => {
            try {
                await rejectDemoOrderCancellationRequestAction(input);

                toast.success("Solicitação de cancelamento rejeitada.");
            } catch {
                toast.error(
                    "Não foi possível rejeitar a solicitação. Confira os dados atualizados antes de tentar novamente.",
                );

                router.refresh();
            } finally {
                submitting.current = false;
            }
        });
    }

    return (
        <Button type="button" variant="outline" disabled={isPending} onClick={handleReject}>
            {isPending ? "Rejeitando..." : "Rejeitar solicitação"}
        </Button>
    );
}
