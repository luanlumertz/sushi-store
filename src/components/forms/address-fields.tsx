"use client";

import { Controller, type UseFormReturn } from "react-hook-form";
import type { ReactNode } from "react";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Address } from "@/schemas/address";
import { StateCombobox } from "@/components/forms/state-combobox";

type Props = {
    form: UseFormReturn<Address>;
    idPrefix: string;
    complementLabel?: string;
    numberDisabled?: boolean;
    numberControl?: ReactNode;
};

const fields = [
    { name: "street", label: "Rua", placeholder: "Ex.: Rua das Flores" },
    { name: "number", label: "Número", placeholder: "Ex.: 123" },
    { name: "complement", label: "Complemento", placeholder: "Ex.: Apto. 12" },
    { name: "district", label: "Bairro", placeholder: "Ex.: Centro" },
    { name: "city", label: "Cidade", placeholder: "Ex.: São Paulo" },
] as const;

export function AddressFields({
    form,
    idPrefix,
    complementLabel = "Complemento",
    numberDisabled,
    numberControl,
}: Props) {
    const stateId = `${idPrefix}-state`;
    const stateError = form.formState.errors.state;

    return (
        <>
            {fields.map((field) => {
                const id = `${idPrefix}-${field.name}`;
                const error = form.formState.errors[field.name];
                return (
                    <Field key={field.name} data-invalid={!!error}>
                        <FieldLabel htmlFor={id}>
                            {field.name === "complement" ? complementLabel : field.label}
                        </FieldLabel>
                        <div className="flex min-w-0 items-center gap-3">
                            <Input
                                id={id}
                                placeholder={field.placeholder}
                                disabled={field.name === "number" && numberDisabled}
                                aria-invalid={!!error}
                                aria-describedby={error ? `${id}-error` : undefined}
                                {...form.register(field.name)}
                            />
                            {field.name === "number" && numberControl}
                        </div>
                        <FieldError id={`${id}-error`}>{error?.message}</FieldError>
                    </Field>
                );
            })}
            <Field data-invalid={!!stateError}>
                <FieldLabel htmlFor={stateId}>Estado</FieldLabel>
                <Controller
                    name="state"
                    control={form.control}
                    render={({ field }) => (
                        <StateCombobox
                            id={stateId}
                            value={field.value}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            triggerRef={field.ref}
                            errorId={stateError ? `${stateId}-error` : undefined}
                            disabled={form.formState.isSubmitting}
                        />
                    )}
                />
                <FieldError id={`${stateId}-error`}>{stateError?.message}</FieldError>
            </Field>
        </>
    );
}
