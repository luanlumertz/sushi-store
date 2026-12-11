import { useCartStore } from "@/components/providers/context-stores-provider";
import { Cart } from "@/types/cart";
import { Button } from "@/components/ui/button";
import { MinusIcon, PlusIcon } from "lucide-react";

type Props = {
    cartItem: Cart;
};

export const CartItemQuantity = ({ cartItem }: Props) => {
    const upsertCartItem = useCartStore((state) => state.upsertCartItem);

    const handlePlusButton = () => {
        upsertCartItem(cartItem.product, 1);
    };

    const handleMinusButton = () => {
        upsertCartItem(cartItem.product, -1);
    };

    return (
        <div className="flex items-center gap-2">
            <Button
                type="button"
                onClick={handleMinusButton}
                variant={"outline"}
                size={"icon"}
                aria-label={`Diminuir quantidade de ${cartItem.product.name}`}
                className="size-10"
            >
                <MinusIcon aria-hidden="true" />
            </Button>

            <span className="min-w-5 text-center font-medium tabular-nums">
                {cartItem.quantity}
            </span>

            <Button
                type="button"
                onClick={handlePlusButton}
                variant={"outline"}
                size={"icon"}
                aria-label={`Aumentar quantidade de ${cartItem.product.name}`}
                className="size-10"
            >
                <PlusIcon aria-hidden="true" />
            </Button>
        </div>
    );
};
