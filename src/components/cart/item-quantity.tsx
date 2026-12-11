import { useCartStore } from "@/components/providers/context-stores-provider";
import { Cart } from "@/types/cart";
import { QuantityStepper } from "@/components/ui/quantity-stepper";

type Props = {
    cartItem: Cart;
};

export const CartItemQuantity = ({ cartItem }: Props) => {
    const upsertCartItem = useCartStore((state) => state.upsertCartItem);

    return (
        <QuantityStepper
            quantity={cartItem.quantity}
            productName={cartItem.product.name}
            onDecrease={() => upsertCartItem(cartItem.product, -1)}
            onIncrease={() => upsertCartItem(cartItem.product, 1)}
        />
    );
};
