import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
    quantity: number;
    productName: string;
    onDecrease: () => void;
    onIncrease: () => void;
    decreaseDisabled?: boolean;
    increaseDisabled?: boolean;
    labelledBy?: string;
    describedBy?: string;
};

export function QuantityStepper({
    quantity,
    productName,
    onDecrease,
    onIncrease,
    decreaseDisabled,
    increaseDisabled,
    labelledBy,
    describedBy,
}: Props) {
    return (
        <div
            role="group"
            aria-label={labelledBy ? undefined : `Quantidade de ${productName}`}
            aria-labelledby={labelledBy}
            aria-describedby={describedBy}
            className="flex items-center gap-2"
        >
            <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-10"
                aria-label={`Diminuir quantidade de ${productName}`}
                onClick={onDecrease}
                disabled={decreaseDisabled}
            >
                <Minus aria-hidden="true" />
            </Button>
            <span
                aria-live="polite"
                aria-atomic="true"
                className="min-w-5 text-center font-medium tabular-nums"
            >
                {quantity}
            </span>
            <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-10"
                aria-label={`Aumentar quantidade de ${productName}`}
                onClick={onIncrease}
                disabled={increaseDisabled}
            >
                <Plus aria-hidden="true" />
            </Button>
        </div>
    );
}
