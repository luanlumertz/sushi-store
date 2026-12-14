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

type CartReviewData = Awaited<ReturnType<typeof getDemoCheckoutCartAction>>;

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
    const [review, setReview] = useState<CartReviewData | null>(null);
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
                    className="w-full"
                    disabled={input.items.length === 0 || isPending}
                    onClick={handleReview}
                >
                    {isPending ? "Conferindo..." : "Revisar carrinho"}
                </Button>
            </DialogTrigger>

            <DialogContent
                className="max-h-[calc(100dvh-1.5rem)] max-w-[calc(100%-1.5rem)] gap-6 overflow-y-auto border p-5 sm:max-w-[calc(100%-3rem)] md:p-8 lg:max-w-[1104px]"
                showCloseButton={!isCreatingOrder}
                onEscapeKeyDown={(event) => {
                    if (
                        event.target instanceof HTMLElement &&
                        event.target.closest('[data-slot="state-combobox-popup"][data-open]')
                    ) {
                        event.preventDefault();
                    }
                }}
            >
                {!review && (
                    <DialogHeader className="pr-8">
                        <DialogTitle className="text-[30px] leading-[1.45] font-semibold md:text-[36px]">
                            Finalizar pedido
                        </DialogTitle>
                        <DialogDescription>
                            Confira seu carrinho antes de continuar.
                        </DialogDescription>
                    </DialogHeader>
                )}

                {isPending ? (
                    <p role="status" className="section-card text-muted-foreground">
                        Conferindo seu carrinho…
                    </p>
                ) : error ? (
                    <p
                        role="alert"
                        className="rounded-xl bg-destructive-surface p-5 text-destructive"
                    >
                        {error}
                    </p>
                ) : review ? (
                    <CheckoutFlow
                        cart={review.cart}
                        cartRevision={cartRevision}
                        suggestedName={review.suggestedName}
                        addressBook={review.addressBook}
                        onOrderPendingChange={setIsCreatingOrder}
                    />
                ) : null}
            </DialogContent>
        </Dialog>
    );
}
