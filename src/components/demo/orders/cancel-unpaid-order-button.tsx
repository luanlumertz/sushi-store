"use client";

import { useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cancelUnpaidDemoOrderAction } from "@/app/actions/demo/order";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import type { CancelUnpaidDemoOrderInput } from "@/schemas/order";

type Props = {
    input: CancelUnpaidDemoOrderInput;
};

export function CancelUnpaidOrderButton({ input }: Props) {
    const router = useRouter();
    const submitting = useRef(false);
    const [isPending, startTransition] = useTransition();

    function handleCancel() {
        if (submitting.current) {
            return;
        }

        submitting.current = true;

        startTransition(async () => {
            try {
                await cancelUnpaidDemoOrderAction(input);

                toast.success("Pedido cancelado.");
            } catch {
                toast.error(
                    "Não foi possível cancelar o pedido. Confira os dados atualizados antes de tentar novamente.",
                );

                router.refresh();
            } finally {
                submitting.current = false;
            }
        });
    }

    return (
        <ConfirmationDialog
            trigger={
                <Button type="button" variant="destructive" className="w-full" disabled={isPending}>
                    {isPending ? "Cancelando..." : "Cancelar pedido"}
                </Button>
            }
            title="Cancelar pedido?"
            description="O pedido será cancelado e o pagamento ficará indisponível."
            cancelLabel="Manter meu pedido"
            confirmLabel="Confirmar cancelamento"
            onConfirm={handleCancel}
        />
    );
}
