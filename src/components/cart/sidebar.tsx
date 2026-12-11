import { Button } from "@/components/ui/button";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";
import { useCartStore } from "@/components/providers/context-stores-provider";
import { CartItem } from "@/components/cart/item";
import type { ReactNode } from "react";
import { formatCurrency } from "@/utils/format-currency";
import { cn } from "@/utils/cn";
import { ShoppingCart } from "lucide-react";

type Props = {
    cartAction?: ReactNode;
};

export const CartSidebar = ({ cartAction }: Props) => {
    const cart = useCartStore((state) => state.cart);
    const clearCart = useCartStore((state) => state.clearCart);

    // O subtotal fica em centavos; a conversão para reais acontece só na exibição.
    let subtotalInCents = 0;

    for (const item of cart) {
        subtotalInCents += item.quantity * item.product.priceInCents;
    }

    return (
        <Sheet>
            <SheetTrigger asChild>
                <Button
                    aria-label={cart.length > 0 ? `Carrinho (${cart.length})` : "Carrinho"}
                    className="relative size-11 p-0 md:h-[46px] md:w-auto md:px-[18px] md:py-3"
                >
                    <ShoppingCart aria-hidden="true" />
                    <span className="hidden md:inline">
                        Carrinho{cart.length > 0 && ` (${cart.length})`}
                    </span>
                    {cart.length > 0 && (
                        <span
                            aria-hidden="true"
                            className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-red-600 ring-2 ring-header md:hidden"
                        />
                    )}
                </Button>
            </SheetTrigger>
            <SheetContent className="gap-0 overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-[440px]">
                <SheetHeader className="gap-2 border-b p-5 pr-12 md:p-7 md:pr-12">
                    <SheetTitle className="text-xl font-semibold">Seu carrinho</SheetTitle>
                    <SheetDescription>Confira os itens e ajuste as quantidades.</SheetDescription>
                </SheetHeader>

                <div className={cn("p-5 md:p-7", cart.length > 0 && "pt-2 md:pt-3")}>
                    {cart.length === 0 ? (
                        <div className="section-card space-y-2">
                            <p className="font-semibold">Seu carrinho está vazio</p>
                            <p className="text-muted-foreground">
                                Adicione produtos do cardápio para começar.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <div className="flex justify-end">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="text-muted-foreground hover:text-destructive"
                                    onClick={clearCart}
                                >
                                    Limpar carrinho
                                </Button>
                            </div>
                            <ul aria-label="Itens do carrinho" className="space-y-4">
                                {cart.map((item) => (
                                    <CartItem key={item.product.id} item={item} />
                                ))}
                            </ul>
                        </div>
                    )}
                </div>

                <SheetFooter className="gap-4 border-t bg-card p-5 md:p-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span>Subtotal</span>
                        <strong className="text-xl tabular-nums">
                            {formatCurrency(subtotalInCents)}
                        </strong>
                    </div>

                    {cartAction ?? (
                        <div className="space-y-3">
                            <Button type="button" className="w-full" disabled>
                                Finalizar compra
                            </Button>
                            <p className="rounded-lg bg-info p-3 text-xs text-info-foreground">
                                Compras reais estão desabilitadas. Use a Demo para experimentar o
                                checkout.
                            </p>
                        </div>
                    )}
                </SheetFooter>
            </SheetContent>
        </Sheet>
    );
};
