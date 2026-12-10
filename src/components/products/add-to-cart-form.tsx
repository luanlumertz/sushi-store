"use client";

import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
    getDemoProductForCartAction,
    getStoreProductForCartAction,
} from "@/app/actions/catalog-product";
import { useCartStore } from "@/components/providers/context-stores-provider";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/utils/format-currency";
import { productQuantitySchema } from "@/schemas/product";
import type { Product } from "@/types/product";

type Props = {
    product: Product;
    mode: "STORE" | "DEMO";
    contextId: string;
    isAvailable?: boolean;
    showQuantity?: boolean;
};

export function AddToCartForm({
    product,
    mode,
    contextId,
    isAvailable = true,
    showQuantity = true,
}: Props) {
    const router = useRouter();
    const quantityId = useId();
    const [quantity, setQuantity] = useState("1");
    const [error, setError] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();
    const submitting = useRef(false);
    const mounted = useRef(false);
    const upsertCartItem = useCartStore((state) => state.upsertCartItem);
    const existingQuantity = useCartStore(
        (state) => state.cart.find((item) => item.product.id === product.id)?.quantity ?? 0,
    );
    const parsedQuantity = productQuantitySchema.safeParse(Number(quantity));
    const subtotal = parsedQuantity.success ? parsedQuantity.data * product.priceInCents : NaN;

    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current || !isAvailable) return;
        if (!parsedQuantity.success) {
            setError(parsedQuantity.error.issues[0].message);
            return;
        }
        setError(null);
        submitting.current = true;
        const amount = parsedQuantity.data;
        startTransition(async () => {
            try {
                const input = { productId: product.id, quantity: amount };
                const currentProduct =
                    mode === "DEMO"
                        ? await getDemoProductForCartAction({ ...input, contextId })
                        : await getStoreProductForCartAction(input);
                if (!mounted.current) return;
                const nextQuantity = existingQuantity + amount;
                if (
                    !Number.isSafeInteger(nextQuantity) ||
                    !Number.isSafeInteger(currentProduct.priceInCents * nextQuantity)
                ) {
                    setError("Escolha uma quantidade menor para adicionar ao carrinho.");
                    return;
                }
                upsertCartItem(currentProduct, amount);
                setQuantity("1");
                toast.success("Adicionado ao carrinho", {
                    description: `${amount} × ${currentProduct.name}`,
                });
                if (
                    currentProduct.priceInCents !== product.priceInCents ||
                    currentProduct.name !== product.name ||
                    currentProduct.image !== product.image ||
                    currentProduct.category !== product.category
                ) {
                    router.refresh();
                }
            } catch {
                if (!mounted.current) return;
                setError(
                    "Não foi possível adicionar o produto. Confira os detalhes atualizados antes de tentar novamente.",
                );
                router.refresh();
            } finally {
                submitting.current = false;
            }
        });
    }

    return (
        <form onSubmit={handleSubmit} noValidate className="space-y-3">
            {showQuantity && (
                <>
                    <Field data-invalid={!!error}>
                        <FieldLabel htmlFor={quantityId}>Quantidade</FieldLabel>
                        <Input
                            id={quantityId}
                            type="number"
                            min={1}
                            step={1}
                            inputMode="numeric"
                            value={quantity}
                            disabled={isPending || !isAvailable}
                            aria-invalid={!!error}
                            aria-describedby={error ? `${quantityId}-error` : undefined}
                            onChange={(event) => {
                                setQuantity(event.target.value);
                                setError(null);
                            }}
                        />
                    </Field>
                    <p>
                        Subtotal:{" "}
                        {Number.isSafeInteger(subtotal) && subtotal > 0
                            ? formatCurrency(subtotal)
                            : "—"}
                    </p>
                </>
            )}
            {error && (
                <FieldError id={`${quantityId}-error`} role="alert">
                    {error}
                </FieldError>
            )}
            <Button
                type="submit"
                variant={showQuantity ? "default" : "outline"}
                className="w-full"
                aria-label={`Adicionar ${product.name} ao carrinho`}
                disabled={isPending || !isAvailable}
            >
                {isPending
                    ? "Adicionando..."
                    : showQuantity
                      ? "Adicionar ao carrinho"
                      : "Adicionar"}
            </Button>
        </form>
    );
}
