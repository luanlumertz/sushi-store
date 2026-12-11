"use client";

import { useCartStore } from "@/components/providers/context-stores-provider";
import { Field, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import type { Cart } from "@/types/cart";
import { ChevronDown } from "lucide-react";

type Props = {
    cartItem: Cart;
};

export function CartItemNotes({ cartItem }: Props) {
    const setCartItemNotes = useCartStore((state) => state.setCartItemNotes);

    const fieldId = `cart-notes-${cartItem.product.id}`;

    return (
        <details className="group border-t pt-2">
            <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                {cartItem.notes.trim() ? "Editar observação" : "Adicionar observação"}
                <ChevronDown aria-hidden="true" className="size-4 group-open:rotate-180" />
            </summary>
            <Field className="pt-1">
                <FieldLabel htmlFor={fieldId} className="sr-only">
                    Observação para {cartItem.product.name}
                </FieldLabel>
                <Textarea
                    id={fieldId}
                    rows={2}
                    placeholder="Ex.: sem cebolinha"
                    className="min-h-20 bg-card px-3.5 py-3 dark:bg-card"
                    value={cartItem.notes}
                    onChange={(event) => setCartItemNotes(cartItem.product.id, event.target.value)}
                />
            </Field>
        </details>
    );
}
