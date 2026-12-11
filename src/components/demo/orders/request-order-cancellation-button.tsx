"use client";

import { useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { requestPaidDemoOrderCancellationAction } from "@/app/actions/demo/order";
import { Button } from "@/components/ui/button";
import type { RequestPaidDemoOrderCancellationInput } from "@/schemas/order";

type Props = {
    input: RequestPaidDemoOrderCancellationInput;
};

export function RequestOrderCancellationButton({ input }: Props) {
    const router = useRouter();
    const submitting = useRef(false);
    const [isPending, startTransition] = useTransition();

    function handleRequest() {
        if (submitting.current) {
            return;
        }

        submitting.current = true;

        startTransition(async () => {
            try {
                await requestPaidDemoOrderCancellationAction(input);

                toast.success("Solicitação de cancelamento enviada.");
            } catch {
                toast.error(
                    "Não foi possível solicitar o cancelamento. Confira os dados atualizados antes de tentar novamente.",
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
            className="w-full"
            disabled={isPending}
            onClick={handleRequest}
        >
            {isPending ? "Enviando solicitação..." : "Solicitar cancelamento"}
        </Button>
    );
}
