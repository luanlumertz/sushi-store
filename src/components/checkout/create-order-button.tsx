"use client";

import { useRef, useState, useTransition } from "react";
import { createDemoOrderAction } from "@/app/actions/demo/order";
import type { CreateOrderInput } from "@/schemas/order";
import type { createDemoOrder } from "@/services/orders/order";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/utils/format-currency";

type CreatedOrder = Awaited<ReturnType<typeof createDemoOrder>>;

type Props = {
    input: CreateOrderInput;
    totalInCents: number;
    onCreated: (order: CreatedOrder) => void;
    onPendingChange: (pending: boolean) => void;
};

export function CreateOrderButton({ input, totalInCents, onCreated, onPendingChange }: Props) {
    const [error, setError] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();
    const submitting = useRef(false);

    function handleCreate() {
        if (submitting.current) {
            return;
        }

        submitting.current = true;
        setError(null);
        onPendingChange(true);

        startTransition(async () => {
            try {
                const order = await createDemoOrderAction(input);
                if ("error" in order) {
                    setError(order.error);
                    return;
                }

                onCreated(order);
            } catch {
                setError("Não foi possível confirmar a criação do pedido. Tente novamente.");
            } finally {
                submitting.current = false;
                onPendingChange(false);
            }
        });
    }

    return (
        <div className="space-y-3">
            {error && (
                <p role="alert" className="rounded-lg bg-destructive-surface p-3 text-destructive">
                    {error}
                </p>
            )}

            <Button
                type="button"
                className="h-auto min-h-[46px] w-full whitespace-normal"
                disabled={isPending}
                onClick={handleCreate}
            >
                {isPending
                    ? "Criando pedido…"
                    : `Confirmar pedido · ${formatCurrency(totalInCents)}`}
            </Button>
        </div>
    );
}
