"use client";

import { AddressFields } from "@/components/forms/address-fields";
import { PostalCodeField } from "@/components/forms/postal-code-field";

import { useCheckoutStore } from "@/components/providers/context-stores-provider";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/layout/back-navigation";
import { addressSchema, type Address } from "@/schemas/address";
import { usePostalCodeLookup } from "@/hooks/use-postal-code-lookup";

type Props = {
    onBack: () => void;
    onContinue: (address: Address) => void;
};

export const CheckoutAddressForm = ({ onBack, onContinue }: Props) => {
    const { postalCode, ...address } = useCheckoutStore((state) => state.address);
    const setAddress = useCheckoutStore((state) => state.setAddress);

    const parsedState = addressSchema.shape.state.safeParse(address.state);

    const form = useForm<Address>({
        resolver: zodResolver(addressSchema),
        defaultValues: {
            ...address,
            state: parsedState.success ? parsedState.data : undefined,
        },
    });
    const lookup = usePostalCodeLookup(form, postalCode);

    function onSubmit(values: Address) {
        if (lookup.isLookingUp) return;
        setAddress({ ...values, postalCode: lookup.postalCode });
        onContinue(values);
    }

    return (
        <form onSubmit={form.handleSubmit(onSubmit)} className="section-card min-w-0 space-y-4">
            <header className="space-y-2">
                <BackButton onClick={onBack} disabled={lookup.isLookingUp}>
                    Voltar aos dados
                </BackButton>
                <h2 className="text-xl font-semibold">Endereço de entrega</h2>
            </header>
            <fieldset disabled={lookup.isLookingUp} className="min-w-0 space-y-4">
                <PostalCodeField idPrefix="checkout" lookup={lookup} />
                <div className="grid gap-4 sm:grid-cols-2">
                    <AddressFields form={form} idPrefix="checkout" />
                </div>

                <Button type="submit" className="w-full">
                    Revisar pedido
                </Button>
            </fieldset>
        </form>
    );
};
