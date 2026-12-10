"use client";

import { useState, useTransition } from "react";
import { getDemoCheckoutCartAction } from "@/app/actions/demo/checkout";
import { useCartStore } from "@/components/providers/context-stores-provider";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import type { CheckoutCartInput } from "@/schemas/checkout";
import { CheckoutFlow } from "@/components/checkout/checkout-flow";

type CheckoutCart = Awaited<ReturnType<typeof getDemoCheckoutCartAction>>;

export function DemoCartReview() {
    const cart = useCartStore((state) => state.cart);
    const revision = useCartStore((state) => state.revision);

    const input: CheckoutCartInput = {
        items: cart.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
            notes: item.notes,
        })),
    };

    return <ReviewButton key={revision} input={input} cartRevision={revision} />;
}

function ReviewButton({ input, cartRevision }: { input: CheckoutCartInput; cartRevision: string }) {
    const [open, setOpen] = useState(false);
    const [isCreatingOrder, setIsCreatingOrder] = useState(false);
    const [review, setReview] = useState<CheckoutCart | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();

    function handleReview() {
        setReview(null);
        setError(null);

        startTransition(async () => {
            try {
                const result = await getDemoCheckoutCartAction(input);
                setReview(result);
            } catch {
                setError(
                    "Não foi possível revisar o carrinho. Confira se o restaurante está aberto e os produtos continuam disponíveis.",
                );
            }
        });
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (!nextOpen && isCreatingOrder) {
                    return;
                }

                setOpen(nextOpen);
            }}
        >
            <DialogTrigger asChild>
                <Button
                    type="button"
                    disabled={input.items.length === 0 || isPending}
                    onClick={handleReview}
                >
                    {isPending ? "Conferindo..." : "Revisar carrinho"}
                </Button>
            </DialogTrigger>

            <DialogContent
                className="max-h-[85dvh] overflow-y-auto"
                showCloseButton={!isCreatingOrder}
            >
                <DialogHeader>
                    <DialogTitle>Dados e revisão do pedido</DialogTitle>
                    <DialogDescription>
                        Informe seus dados e confira os itens. O pedido de demonstração será criado
                        somente ao confirmar no final.
                    </DialogDescription>
                </DialogHeader>

                {isPending ? (
                    <p role="status">Conferindo seu carrinho...</p>
                ) : error ? (
                    <p role="alert" className="text-destructive">
                        {error}
                    </p>
                ) : review ? (
                    <CheckoutFlow
                        cart={review}
                        cartRevision={cartRevision}
                        onOrderPendingChange={setIsCreatingOrder}
                    />
                ) : null}
            </DialogContent>
        </Dialog>
    );
}
