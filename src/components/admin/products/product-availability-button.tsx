"use client";

import { Button } from "@/components/ui/button";
import { useTransition } from "react";
import { toast } from "sonner";

type Props = {
    productId: string;
    productName: string;
    isAvailable: boolean;
    setAvailabilityAction: (productId: string, isAvailable: boolean) => Promise<void>;
};

export function ProductAvailabilityButton({
    productId,
    productName,
    isAvailable,
    setAvailabilityAction,
}: Props) {
    const [isPending, startTransition] = useTransition();

    function handleAvailabilityChange(nextAvailability: boolean) {
        startTransition(async () => {
            try {
                await setAvailabilityAction(productId, nextAvailability);

                toast.success(
                    nextAvailability ? "Produto disponibilizado." : "Produto indisponibilizado.",
                );
            } catch {
                toast.error("Não foi possível alterar a disponibilidade. Tente novamente.");
            }
        });
    }

    return (
        <Button
            onClick={() => handleAvailabilityChange(!isAvailable)}
            type="button"
            disabled={isPending}
            aria-label={`${isAvailable ? "Indisponibilizar" : "Disponibilizar"} ${productName}`}
        >
            {isPending ? "Salvando..." : isAvailable ? "Indisponibilizar" : "Disponibilizar"}
        </Button>
    );
}
