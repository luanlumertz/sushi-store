"use client";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { usePostalCodeLookup } from "@/hooks/use-postal-code-lookup";

type Props = {
    idPrefix: string;
    lookup: ReturnType<typeof usePostalCodeLookup>;
};

export function PostalCodeField({ idPrefix, lookup }: Props) {
    const id = `${idPrefix}-postal-code`;

    return (
        <Field data-invalid={!!lookup.error}>
            <FieldLabel htmlFor={id}>CEP (opcional)</FieldLabel>
            <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                    id={id}
                    inputMode="numeric"
                    autoComplete="postal-code"
                    placeholder="00000-000"
                    aria-invalid={!!lookup.error}
                    aria-describedby={lookup.error ? `${id}-error` : undefined}
                    value={lookup.postalCode.replace(/^(\d{5})(\d)/, "$1-$2")}
                    onChange={(event) => lookup.updatePostalCode(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key !== "Enter") return;
                        event.preventDefault();
                        void lookup.searchPostalCode();
                    }}
                />
                <Button type="button" variant="outline" onClick={lookup.searchPostalCode}>
                    {lookup.isLookingUp ? "Buscando CEP..." : "Buscar CEP"}
                </Button>
            </div>
            <FieldError id={`${id}-error`}>{lookup.error}</FieldError>
        </Field>
    );
}
