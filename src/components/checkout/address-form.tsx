"use client";

import { AddressFields } from "@/components/forms/address-fields";

import { useCheckoutStore } from "@/components/providers/context-stores-provider";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { addressSchema, type Address } from "@/schemas/address";

type Props = {
    onBack: () => void;
    onContinue: (address: Address) => void;
};

export const CheckoutAddressForm = ({ onBack, onContinue }: Props) => {
    const address = useCheckoutStore((state) => state.address);
    const setAddress = useCheckoutStore((state) => state.setAddress);

    const parsedState = addressSchema.shape.state.safeParse(address.state);

    const form = useForm<Address>({
        resolver: zodResolver(addressSchema),
        defaultValues: {
            ...address,
            state: parsedState.success ? parsedState.data : undefined,
        },
    });

    function onSubmit(values: Address) {
        setAddress(values);
        onContinue(values);
    }

    return (
        <form onSubmit={form.handleSubmit(onSubmit)}>
            <div className="grid grid-cols-2 gap-4">
                <AddressFields form={form} idPrefix="checkout" />
            </div>

            <div className="flex justify-between mt-4">
                <Button type="button" variant="link" onClick={onBack}>
                    Voltar
                </Button>

                <Button type="submit">Continuar</Button>
            </div>
        </form>
    );
};
