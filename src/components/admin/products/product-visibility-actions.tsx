"use client";

import { useRef, useState, useTransition } from "react";
import { Ellipsis } from "lucide-react";
import { toast } from "sonner";
import {
    setDemoProductAvailabilityAction,
    setDemoProductStatusAction,
} from "@/app/actions/demo/product";
import {
    setStoreProductAvailabilityAction,
    setStoreProductStatusAction,
} from "@/app/actions/store/product";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusBadge } from "@/components/ui/status-badge";
import { productStatusLabels } from "@/data/product-status-labels";
import type { ProductStatus } from "@/generated/prisma/enums";

type Props = {
    mode: "STORE" | "DEMO";
    product: { id: string; name: string; status: ProductStatus; isAvailable: boolean };
    compact?: boolean;
};

const publicationChanges = {
    PUBLISHED: {
        label: "Publicar produto",
        description: "O produto aparece no cardápio enquanto estiver disponível.",
        destructive: false,
    },
    DRAFT: {
        label: "Mover para rascunho",
        description: "O produto ficará oculto no cardápio até ser publicado novamente.",
        destructive: false,
    },
    ARCHIVED: {
        label: "Arquivar produto",
        description: "O produto sairá do cardápio. Os pedidos já registrados serão preservados.",
        destructive: true,
    },
} satisfies Record<ProductStatus, { label: string; description: string; destructive: boolean }>;

const publicationBadges = { PUBLISHED: "success", DRAFT: "warning", ARCHIVED: "info" } as const;

export function ProductVisibilityActions({ mode, product, compact = false }: Props) {
    const [selection, setSelection] = useState<ProductStatus | "availability" | null>(null);
    const [isPending, startTransition] = useTransition();
    const lastTrigger = useRef<HTMLButtonElement>(null);
    const setStatus = mode === "STORE" ? setStoreProductStatusAction : setDemoProductStatusAction;
    const setAvailability =
        mode === "STORE" ? setStoreProductAvailabilityAction : setDemoProductAvailabilityAction;
    const publicationOptions = (["PUBLISHED", "DRAFT", "ARCHIVED"] as const)
        .filter((status) => status !== product.status)
        .map((status) => ({
            ...publicationChanges[status],
            value: status,
            label:
                product.status === "ARCHIVED" && status === "DRAFT"
                    ? "Restaurar como rascunho"
                    : publicationChanges[status].label,
            save: () => setStatus(product.id, status),
        }));
    const options = [
        ...publicationOptions,
        {
            value: "availability" as const,
            label: product.isAvailable ? "Indisponibilizar" : "Disponibilizar",
            description: product.isAvailable
                ? "O produto ficará indisponível no cardápio. Pedidos já feitos serão preservados."
                : "O produto ficará disponível no cardápio se estiver publicado.",
            destructive: product.isAvailable,
            save: () => setAvailability(product.id, !product.isAvailable),
        },
    ];

    const selected = options.find((option) => option.value === selection);

    function confirmChange() {
        if (!selected || isPending) return;
        startTransition(async () => {
            try {
                await selected.save();
                setSelection(null);
                toast.success("Visibilidade do produto atualizada.");
            } catch {
                toast.error("Não foi possível atualizar o produto. Tente novamente.");
            }
        });
    }

    return (
        <>
            {compact ? (
                <DropdownMenu modal={false}>
                    <DropdownMenuTrigger asChild>
                        <Button
                            ref={lastTrigger}
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label={`Gerenciar ${product.name}`}
                            disabled={isPending}
                        >
                            <Ellipsis aria-hidden="true" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-max max-w-64">
                        {options.map((option) => (
                            <DropdownMenuItem
                                key={option.value}
                                variant={option.destructive ? "destructive" : "default"}
                                className="min-h-10 px-3"
                                onSelect={() => setSelection(option.value)}
                            >
                                {option.label}
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
            ) : (
                <section className="section-card space-y-4">
                    <StatusBadge variant={publicationBadges[product.status]}>
                        {productStatusLabels[product.status]}
                    </StatusBadge>
                    <h2 className="text-lg font-semibold">Visibilidade</h2>
                    <p className="text-sm text-muted-foreground">
                        {product.status === "PUBLISHED" && product.isAvailable
                            ? "Este produto está disponível no cardápio."
                            : "Para aparecer no cardápio, o produto precisa estar publicado e disponível."}
                    </p>
                    <div className="grid gap-2">
                        {options.map((option) => (
                            <Button
                                key={option.value}
                                type="button"
                                variant={
                                    option.value === "PUBLISHED"
                                        ? "default"
                                        : option.destructive
                                          ? "destructive"
                                          : "outline"
                                }
                                disabled={isPending}
                                className="h-auto min-h-11.5 whitespace-normal"
                                onClick={(event) => {
                                    lastTrigger.current = event.currentTarget;
                                    setSelection(option.value);
                                }}
                            >
                                {option.label}
                            </Button>
                        ))}
                    </div>
                </section>
            )}

            <Dialog
                open={!!selected}
                onOpenChange={(open) => {
                    if (!open && !isPending) setSelection(null);
                }}
            >
                {selected && (
                    <DialogContent
                        className="sm:max-w-lg"
                        showCloseButton={false}
                        onCloseAutoFocus={(event) => {
                            if (lastTrigger.current?.isConnected) {
                                event.preventDefault();
                                lastTrigger.current.focus();
                            }
                        }}
                    >
                        <DialogHeader className="gap-3">
                            <StatusBadge variant={selected.destructive ? "warning" : "info"}>
                                {productStatusLabels[product.status]}
                            </StatusBadge>
                            <DialogTitle className="text-xl font-semibold">
                                {selected.label}?
                            </DialogTitle>
                            <DialogDescription>
                                <strong className="block wrap-break-word text-foreground">
                                    {product.name}
                                </strong>
                                <span className="mt-2 block">{selected.description}</span>
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter className="flex-col sm:flex-row-reverse sm:justify-start">
                            <Button
                                type="button"
                                variant={selected.destructive ? "destructive" : "default"}
                                disabled={isPending}
                                onClick={confirmChange}
                            >
                                {isPending ? "Salvando..." : selected.label}
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={isPending}
                                onClick={() => setSelection(null)}
                            >
                                Cancelar
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                )}
            </Dialog>
        </>
    );
}
