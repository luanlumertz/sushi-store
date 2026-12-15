"use client";

import { useState, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import z from "zod";
import { AddressFields } from "@/components/forms/address-fields";
import { PostalCodeField } from "@/components/forms/postal-code-field";
import { DeliveryPinPicker } from "@/components/forms/delivery-pin-picker";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { usePostalCodeLookup } from "@/hooks/use-postal-code-lookup";
import {
    addressSchema,
    deliveryReferenceSchema,
    postalCodeSchema,
    type Address,
    type DeliveryAddress,
    type DeliveryPinAddressDraft,
} from "@/schemas/address";
import type { ContextType } from "@/generated/prisma/client";
import type { Coordinates } from "@/schemas/location";

type Props = {
    type?: ContextType;
    contextId: string;
    idPrefix: string;
    initialAddress?: DeliveryAddress;
    children?: ReactNode;
    submitLabel: string;
    submittingLabel: string;
    onSubmit: (address: DeliveryAddress) => void | string | Promise<void | string>;
    onCancel?: () => void;
};

const addressWithoutNumberFormSchema = addressSchema.extend({ number: z.string().trim() });

export function DeliveryAddressForm({
    type = "DEMO",
    contextId,
    idPrefix,
    initialAddress,
    children,
    submitLabel,
    submittingLabel,
    onSubmit,
    onCancel,
}: Props) {
    const [withoutNumber, setWithoutNumber] = useState(initialAddress?.withoutNumber === true);
    const [reference, setReference] = useState(
        initialAddress?.withoutNumber ? initialAddress.reference : "",
    );
    const [pin, setPin] = useState<Coordinates | null>(
        initialAddress?.withoutNumber ? initialAddress.pin : null,
    );
    const [mapOpen, setMapOpen] = useState(false);
    const form = useForm<Address>({
        resolver: zodResolver(withoutNumber ? addressWithoutNumberFormSchema : addressSchema),
        defaultValues: {
            street: initialAddress?.street,
            number: initialAddress && !initialAddress.withoutNumber ? initialAddress.number : "",
            complement: initialAddress?.complement,
            district: initialAddress?.district,
            city: initialAddress?.city,
            state: initialAddress?.state,
        },
    });
    const lookup = usePostalCodeLookup(form, initialAddress?.postalCode);
    const [submitError, setSubmitError] = useState<string>();
    const [referenceError, setReferenceError] = useState<string>();
    const [pinError, setPinError] = useState<string>();
    const { isSubmitting } = form.formState;

    function getAddressDraft(): DeliveryPinAddressDraft {
        const { street, district, city, state } = form.getValues();
        const cep = postalCodeSchema.safeParse(lookup.postalCode);
        return { street, district, city, state: state || undefined, postalCode: cep.data };
    }

    function confirmPin(point: Coordinates, suggestion: DeliveryPinAddressDraft) {
        setPin(point);
        setPinError(undefined);
        for (const field of ["street", "district", "city", "state"] as const) {
            const value = suggestion[field];
            if (!value || form.getValues(field)?.trim()) continue;
            if (field === "state") {
                if (suggestion.state)
                    form.setValue(field, suggestion.state, { shouldValidate: true });
            } else {
                form.setValue(field, value, { shouldValidate: true });
            }
        }
        if (!lookup.postalCode && suggestion.postalCode)
            lookup.updatePostalCode(suggestion.postalCode);
    }

    async function submit(values: Address) {
        if (lookup.isLookingUp || (withoutNumber && mapOpen)) return;
        setSubmitError(undefined);
        const postalCode = lookup.postalCode
            ? postalCodeSchema.safeParse(lookup.postalCode)
            : undefined;
        if (postalCode && !postalCode.success) {
            lookup.setError(postalCode.error.issues[0].message);
            return;
        }
        let address: DeliveryAddress = { ...values, postalCode: postalCode?.data };
        if (withoutNumber) {
            const parsedReference = deliveryReferenceSchema.safeParse(reference);
            setReferenceError(parsedReference.error?.issues[0]?.message);
            setPinError(pin ? undefined : "Marque e confirme o ponto de entrega no mapa.");
            if (!pin || !parsedReference.success) return;
            const { street, complement, district, city, state } = values;
            address = {
                withoutNumber: true,
                pin,
                reference: parsedReference.data,
                street,
                complement,
                district,
                city,
                state,
                postalCode: postalCode?.data,
            };
        }
        const error = await onSubmit(address);
        if (error) setSubmitError(error);
    }

    return (
        <form onSubmit={form.handleSubmit(submit)} className="min-w-0">
            <fieldset disabled={isSubmitting || lookup.isLookingUp} className="min-w-0 space-y-4">
                <PostalCodeField idPrefix={idPrefix} lookup={lookup} />
                <div className="grid gap-4 sm:grid-cols-2">
                    <AddressFields
                        form={form}
                        idPrefix={idPrefix}
                        numberDisabled={withoutNumber}
                        numberControl={
                            <label className="flex shrink-0 items-center gap-2 text-sm font-medium">
                                <input
                                    type="checkbox"
                                    checked={withoutNumber}
                                    className="size-4 accent-primary"
                                    onChange={(event) => {
                                        setWithoutNumber(event.target.checked);
                                        setMapOpen(false);
                                        form.clearErrors("number");
                                    }}
                                />
                                Sem número
                            </label>
                        }
                    />
                </div>
                {withoutNumber && (
                    <>
                        <Field data-invalid={!!referenceError}>
                            <FieldLabel htmlFor={`${idPrefix}-reference`}>
                                Ponto de referência
                            </FieldLabel>
                            <Input
                                id={`${idPrefix}-reference`}
                                placeholder="Ex.: Portão azul ao lado da mercearia"
                                value={reference}
                                maxLength={200}
                                aria-invalid={!!referenceError}
                                aria-describedby={
                                    referenceError ? `${idPrefix}-reference-error` : undefined
                                }
                                onChange={(event) => {
                                    setReference(event.target.value);
                                    setReferenceError(undefined);
                                }}
                            />
                            <FieldError id={`${idPrefix}-reference-error`}>
                                {referenceError}
                            </FieldError>
                        </Field>
                        <DeliveryPinPicker
                            type={type}
                            contextId={contextId}
                            point={pin}
                            getDraft={getAddressDraft}
                            onConfirm={confirmPin}
                            onOpenChange={setMapOpen}
                        />
                        <FieldError>{pinError}</FieldError>
                    </>
                )}
                {children}
                <FieldError>{submitError}</FieldError>
                <div className="flex flex-col gap-2 sm:flex-row">
                    {onCancel && (
                        <Button type="button" variant="outline" onClick={onCancel}>
                            Cancelar
                        </Button>
                    )}
                    <Button type="submit" className="flex-1" disabled={withoutNumber && mapOpen}>
                        {isSubmitting ? submittingLabel : submitLabel}
                    </Button>
                </div>
            </fieldset>
        </form>
    );
}
