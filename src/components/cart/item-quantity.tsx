import { useCartStore } from "@/components/providers/context-stores-provider";
import { Cart } from "@/types/cart";
import { Button } from "@/components/ui/button";
import { MinusIcon, PlusIcon } from "lucide-react";

type Props = {
    cartItem: Cart;
};

export const CartItemQuantity = ({ cartItem }: Props) => {
    const { upsertCartItem } = useCartStore((state) => state);

    const handlePlusButton = () => {
        upsertCartItem(cartItem.product, 1);
    };

    const handleMinusButton = () => {
        upsertCartItem(cartItem.product, -1);
    };

    return (
        <div className="flex items-center gap-2">
            <Button
                onClick={handlePlusButton}
                variant={"outline"}
                size={"icon"}
                aria-label={`Aumentar quantidade de ${cartItem.product.name}`}
                className="size-5"
            >
                <PlusIcon className="size-5" />
            </Button>

            <div className="text-xs">{cartItem.quantity}</div>

            <Button
                onClick={handleMinusButton}
                variant={"outline"}
                size={"icon"}
                aria-label={`Diminuir quantidade de ${cartItem.product.name}`}
                className="size-5"
            >
                <MinusIcon className="size-5" />
            </Button>
        </div>
    );
};
