"use client";

import { AddressFields } from "@/components/forms/address-fields";

import { useCheckoutStore } from "@/components/providers/context-stores-provider";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/layout/back-navigation";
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
        <form onSubmit={form.handleSubmit(onSubmit)} className="section-card min-w-0 space-y-4">
            <h2 className="text-xl font-semibold">Endereço de entrega</h2>
            <div className="grid gap-4 sm:grid-cols-2 [&_select]:h-[46px] [&_select]:rounded-lg [&_select]:border-input [&_select]:bg-card [&_select]:px-3.5 [&_select]:focus-visible:outline-2 [&_select]:focus-visible:outline-ring">
                <AddressFields form={form} idPrefix="checkout" />
            </div>

            <div className="flex flex-wrap items-center gap-3">
                <BackButton onClick={onBack}>Voltar aos dados</BackButton>

                <Button type="submit" className="flex-1">
                    Revisar pedido
                </Button>
            </div>
        </form>
    );
};
