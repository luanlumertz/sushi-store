"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { linkDemoOrdersAction } from "@/app/actions/demo/order";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { orderStatusLabels } from "@/data/order-status-labels";
import { formatCurrency } from "@/utils/format-currency";
import { MAX_ORDERS_TO_LINK } from "@/schemas/order";
import type { getLinkableDemoOrders } from "@/services/orders/order-linking";

type Props = {
    contextId: string;
    userId: string;
    email: string;
    orders: Awaited<ReturnType<typeof getLinkableDemoOrders>>;
};

export function LinkOrdersForm({ contextId, userId, email, orders }: Props) {
    const [selected, setSelected] = useState<string[]>([]);
    const [open, setOpen] = useState(false);
    const [isPending, startTransition] = useTransition();
    const submitting = useRef(false);
    const router = useRouter();
    const selection = orders.filter((order) => selected.includes(order.id));

    function handleConfirm() {
        if (submitting.current || selection.length === 0) return;
        submitting.current = true;

        startTransition(async () => {
            try {
                const result = await linkDemoOrdersAction({
                    contextId,
                    userId,
                    orders: selection.map((order) => ({
                        id: order.id,
                        expectedVersion: order.version,
                    })),
                });
                setSelected([]);
                setOpen(false);
                toast.success(`${result.linked} pedido(s) vinculado(s) à sua conta.`);
            } catch {
                setOpen(false);
                toast.error(
                    "Os pedidos ou a conta podem ter mudado. Confira a lista e tente novamente.",
                );
            } finally {
                submitting.current = false;
                router.refresh();
            }
        });
    }

    if (orders.length === 0) return null;

    return (
        <section className="section-card min-w-0 space-y-4" aria-labelledby="link-orders-title">
            <h2 id="link-orders-title" className="text-xl font-semibold">
                Pedidos feitos sem login
            </h2>
            <p className="text-sm text-muted-foreground">
                Selecione os pedidos ativos desta sessão que deseja vincular à sua conta. Depois de
                vinculados, o acesso será feito por esta conta.
            </p>
            <fieldset disabled={isPending} className="space-y-3">
                <legend className="sr-only">Selecione os pedidos para vincular</legend>
                {orders.map((order) => (
                    <label
                        key={order.id}
                        className="flex cursor-pointer items-start gap-3 rounded-lg border border-input p-3 has-checked:border-primary has-checked:bg-muted"
                    >
                        <input
                            type="checkbox"
                            className="mt-0.5 size-4 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-ring"
                            checked={selected.includes(order.id)}
                            disabled={
                                !selected.includes(order.id) &&
                                selection.length >= MAX_ORDERS_TO_LINK
                            }
                            onChange={(event) =>
                                setSelected((current) =>
                                    event.target.checked
                                        ? [...current, order.id]
                                        : current.filter((id) => id !== order.id),
                                )
                            }
                        />
                        <span className="min-w-0 space-y-1">
                            <span className="block font-medium">
                                Pedido #{order.id.slice(0, 8)}
                            </span>
                            <span className="block text-sm text-muted-foreground">
                                {orderStatusLabels[order.status]} ·{" "}
                                {formatCurrency(order.totalInCents)}
                            </span>
                        </span>
                    </label>
                ))}
                <Button
                    type="button"
                    className="w-full"
                    disabled={selection.length === 0}
                    onClick={() => setOpen(true)}
                >
                    Vincular selecionados ({selection.length})
                </Button>
            </fieldset>
            <Dialog
                open={open}
                onOpenChange={(value) => {
                    if (!isPending) setOpen(value);
                }}
            >
                <DialogContent showCloseButton={!isPending}>
                    <DialogHeader>
                        <DialogTitle>Confirmar vinculação</DialogTitle>
                        <DialogDescription className="wrap-break-word">
                            Vincular {selection.length} pedido(s) à conta {email}? Eles passarão a
                            fazer parte do histórico desta conta.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={isPending}
                            onClick={() => setOpen(false)}
                        >
                            Voltar
                        </Button>
                        <Button
                            type="button"
                            disabled={isPending || selection.length === 0}
                            onClick={handleConfirm}
                        >
                            {isPending ? "Vinculando..." : "Confirmar vinculação"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </section>
    );
}
