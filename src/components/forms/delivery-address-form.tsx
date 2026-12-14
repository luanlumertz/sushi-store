"use client";

import { useState, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { AddressFields } from "@/components/forms/address-fields";
import { PostalCodeField } from "@/components/forms/postal-code-field";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { usePostalCodeLookup } from "@/hooks/use-postal-code-lookup";
import {
    addressSchema,
    postalCodeSchema,
    type Address,
    type DeliveryAddress,
} from "@/schemas/address";

type Props = {
    idPrefix: string;
    initialAddress?: DeliveryAddress;
    children?: ReactNode;
    submitLabel: string;
    submittingLabel: string;
    onSubmit: (address: DeliveryAddress) => void | string | Promise<void | string>;
    onCancel?: () => void;
};

export function DeliveryAddressForm({
    idPrefix,
    initialAddress,
    children,
    submitLabel,
    submittingLabel,
    onSubmit,
    onCancel,
}: Props) {
    const { postalCode, state, ...address } = initialAddress ?? {};
    const form = useForm<Address>({
        resolver: zodResolver(addressSchema),
        defaultValues: { ...address, state },
    });
    const lookup = usePostalCodeLookup(form, postalCode);
    const [submitError, setSubmitError] = useState<string>();
    const { isSubmitting } = form.formState;

    async function submit(values: Address) {
        if (lookup.isLookingUp) return;
        setSubmitError(undefined);
        const postalCode = lookup.postalCode
            ? postalCodeSchema.safeParse(lookup.postalCode)
            : undefined;
        if (postalCode && !postalCode.success) {
            lookup.setError(postalCode.error.issues[0].message);
            return;
        }
        const error = await onSubmit({ ...values, postalCode: postalCode?.data });
        if (error) setSubmitError(error);
    }

    return (
        <form onSubmit={form.handleSubmit(submit)} className="min-w-0">
            <fieldset disabled={isSubmitting || lookup.isLookingUp} className="min-w-0 space-y-4">
                <PostalCodeField idPrefix={idPrefix} lookup={lookup} />
                <div className="grid gap-4 sm:grid-cols-2">
                    <AddressFields form={form} idPrefix={idPrefix} />
                </div>
                {children}
                <FieldError>{submitError}</FieldError>
                <div className="flex flex-col gap-2 sm:flex-row">
                    {onCancel && (
                        <Button type="button" variant="outline" onClick={onCancel}>
                            Cancelar
                        </Button>
                    )}
                    <Button type="submit" className="flex-1">
                        {isSubmitting ? submittingLabel : submitLabel}
                    </Button>
                </div>
            </fieldset>
        </form>
    );
}
