import { Cart } from "@/types/cart";
import { CartItemQuantity } from "@/components/cart/item-quantity";
import Image from "next/image";
import { formatCurrency } from "@/utils/format-currency";
import { CartItemNotes } from "@/components/cart/item-notes";

type Props = {
    item: Cart;
};

export const CartItem = ({ item }: Props) => {
    return (
        <li className="space-y-3 rounded-xl border bg-card p-4 pb-2 text-card-foreground">
            <div className="flex items-start gap-3">
                <Image
                    src={item.product.image}
                    alt=""
                    width={64}
                    height={48}
                    className="aspect-4/3 w-16 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0 space-y-1">
                    <p className="font-semibold wrap-break-word">{item.product.name}</p>
                    <p className="text-xs text-muted-foreground">
                        {formatCurrency(item.product.priceInCents)} por unidade
                    </p>
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
                <CartItemQuantity cartItem={item} />
                <p className="font-semibold tabular-nums">
                    {formatCurrency(item.quantity * item.product.priceInCents)}
                </p>
            </div>

            <CartItemNotes cartItem={item} />
        </li>
    );
};
