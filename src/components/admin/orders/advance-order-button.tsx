"use client";

import { useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { advanceDemoOrderAction } from "@/app/actions/demo/order";
import { advanceStoreOrderAction } from "@/app/actions/store/order";
import { Button } from "@/components/ui/button";
import { orderStatusLabels } from "@/data/order-status-labels";
import type { OrderStatus } from "@/generated/prisma/client";
import type { AdvanceOrderInput } from "@/schemas/order";

type Props = {
    mode: "STORE" | "DEMO";
    input: AdvanceOrderInput;
    nextStatus: OrderStatus;
};

export function AdvanceOrderButton({ mode, input, nextStatus }: Props) {
    const router = useRouter();
    const submitting = useRef(false);
    const [isPending, startTransition] = useTransition();

    function handleAdvance() {
        if (submitting.current) {
            return;
        }

        submitting.current = true;

        startTransition(async () => {
            try {
                if (mode === "STORE") {
                    await advanceStoreOrderAction({
                        orderId: input.orderId,
                        expectedVersion: input.expectedVersion,
                    });
                } else {
                    await advanceDemoOrderAction(input);
                }

                toast.success("Estado do pedido atualizado.");
            } catch {
                toast.error(
                    "Não foi possível avançar o pedido. Confira os dados atualizados antes de tentar novamente.",
                );

                router.refresh();
            } finally {
                submitting.current = false;
            }
        });
    }

    return (
        <Button type="button" disabled={isPending} onClick={handleAdvance}>
            {isPending ? "Atualizando..." : `Avançar para: ${orderStatusLabels[nextStatus]}`}
        </Button>
    );
}
