"use client";

import type { UseFormReturn } from "react-hook-form";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { addressSchema, type Address } from "@/schemas/address";

type Props = {
    form: UseFormReturn<Address>;
    idPrefix: string;
    complementLabel?: string;
};

const fields = [
    { name: "street", label: "Rua" },
    { name: "number", label: "Número" },
    { name: "complement", label: "Complemento" },
    { name: "district", label: "Bairro" },
    { name: "city", label: "Cidade" },
] as const;

export function AddressFields({ form, idPrefix, complementLabel = "Complemento" }: Props) {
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
                        <Input
                            id={id}
                            aria-invalid={!!error}
                            aria-describedby={error ? `${id}-error` : undefined}
                            {...form.register(field.name)}
                        />
                        <FieldError id={`${id}-error`}>{error?.message}</FieldError>
                    </Field>
                );
            })}
            <Field data-invalid={!!stateError}>
                <FieldLabel htmlFor={stateId}>Estado</FieldLabel>
                <select
                    id={stateId}
                    className="w-full rounded-md border bg-background p-2"
                    aria-invalid={!!stateError}
                    aria-describedby={stateError ? `${stateId}-error` : undefined}
                    {...form.register("state")}
                >
                    <option value="">Selecione um estado</option>
                    {addressSchema.shape.state.options.map((state) => (
                        <option key={state} value={state}>
                            {state.toUpperCase()}
                        </option>
                    ))}
                </select>
                <FieldError id={`${stateId}-error`}>{stateError?.message}</FieldError>
            </Field>
        </>
    );
}
