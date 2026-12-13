"use client";

import { useState } from "react";
import { lookupPostalCodeAction } from "@/app/actions/postal-code";
import { AddressFields } from "@/components/forms/address-fields";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import type { StoreSettingsSnapshot } from "@/services/store/store-settings";
import { addressSchema, type Address } from "@/schemas/address";
import { postalCodeSchema, type StoreLocationInput } from "@/schemas/store-settings";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { GeoapifyAttribution } from "@/components/geoapify-attribution";
import { useFormChanges } from "@/hooks/use-form-changes";

type Props = {
    location: StoreSettingsSnapshot["location"];
    saveAction: (data: StoreLocationInput) => Promise<void>;
};

export function StoreLocationForm({ location, saveAction }: Props) {
    const router = useRouter();
    const parsedState = addressSchema.shape.state.safeParse(location?.state);
    const [postalCode, setPostalCode] = useState(location?.postalCode ?? "");
    const [savedPostalCode, setSavedPostalCode] = useState(postalCode);
    const [postalCodeError, setPostalCodeError] = useState<string>();
    const [isLookingUp, setIsLookingUp] = useState(false);

    const form = useForm<Address>({
        resolver: zodResolver(addressSchema),
        defaultValues: {
            street: location?.street ?? "",
            number: location?.number ?? "",
            complement: location?.complement ?? "",
            district: location?.district ?? "",
            city: location?.city ?? "",
            state: parsedState.success ? parsedState.data : undefined,
        },
    });
    const addressHasChanges = useFormChanges(form, addressSchema);
    const hasChanges = addressHasChanges || postalCode !== savedPostalCode;

    async function searchPostalCode() {
        setPostalCodeError(undefined);
        const parsed = postalCodeSchema.safeParse(postalCode);
        if (!parsed.success) {
            setPostalCodeError(parsed.error.issues[0].message);
            return;
        }

        setIsLookingUp(true);
        try {
            const result = await lookupPostalCodeAction(parsed.data);
            if (!result.ok) {
                setPostalCodeError(result.message);
                return;
            }

            const { street, district, city, state } = result.address;
            const options = { shouldDirty: true, shouldValidate: true };
            if (street) form.setValue("street", street, options);
            if (district) form.setValue("district", district, options);
            form.setValue("city", city, options);
            form.setValue("state", state, options);
            toast.success(
                street && district
                    ? "Endereço preenchido. Confira os dados antes de salvar."
                    : "Confira a rua e o bairro e complete os campos que faltarem.",
            );
        } catch {
            setPostalCodeError(
                "Não foi possível consultar o CEP. Preencha o endereço manualmente.",
            );
        } finally {
            setIsLookingUp(false);
        }
    }

    async function onSubmit(values: Address) {
        if (isLookingUp || (location && !hasChanges)) return;
        const parsed = postalCodeSchema.optional().safeParse(postalCode || undefined);
        if (!parsed.success) {
            setPostalCodeError(parsed.error.issues[0].message);
            return;
        }
        form.clearErrors("root");
        setPostalCodeError(undefined);

        try {
            await saveAction({ ...values, postalCode: parsed.data });

            form.reset(values);
            setSavedPostalCode(postalCode);
            toast.success("Localização do restaurante atualizada.");
            router.refresh();
        } catch {
            form.setError("root", {
                message: "Não foi possível salvar. Confira o endereço completo ou tente novamente.",
            });
        }
    }

    return (
        <section className="section-card min-w-0 space-y-4 lg:col-start-1 lg:row-start-1">
            <div className="space-y-1">
                <h2 className="text-lg font-semibold">Endereço do restaurante</h2>
                <p className="text-sm text-muted-foreground">
                    Endereço do restaurante e origem para o cálculo do frete.
                </p>
            </div>

            <form onSubmit={form.handleSubmit(onSubmit)}>
                <fieldset
                    disabled={form.formState.isSubmitting || isLookingUp}
                    className="space-y-4"
                >
                    <Field data-invalid={!!postalCodeError}>
                        <FieldLabel htmlFor="store-location-postal-code">CEP (opcional)</FieldLabel>
                        <div className="flex flex-col gap-2 sm:flex-row">
                            <Input
                                id="store-location-postal-code"
                                inputMode="numeric"
                                autoComplete="postal-code"
                                placeholder="00000-000"
                                aria-invalid={!!postalCodeError}
                                aria-describedby={
                                    postalCodeError ? "store-location-postal-code-error" : undefined
                                }
                                value={postalCode.replace(/^(\d{5})(\d)/, "$1-$2")}
                                onChange={(event) => {
                                    setPostalCode(
                                        event.target.value.replace(/\D/g, "").slice(0, 8),
                                    );
                                    setPostalCodeError(undefined);
                                }}
                                onKeyDown={(event) => {
                                    if (event.key !== "Enter") return;
                                    event.preventDefault();
                                    void searchPostalCode();
                                }}
                            />
                            <Button type="button" variant="outline" onClick={searchPostalCode}>
                                {isLookingUp ? "Buscando CEP..." : "Buscar CEP"}
                            </Button>
                        </div>
                        <FieldError id="store-location-postal-code-error">
                            {postalCodeError}
                        </FieldError>
                    </Field>

                    <AddressFields
                        form={form}
                        idPrefix="store-location"
                        complementLabel="Complemento (opcional)"
                    />

                    {form.formState.errors.root?.message && (
                        <p role="alert" className="text-sm text-destructive">
                            {form.formState.errors.root.message}
                        </p>
                    )}

                    <Button
                        type="submit"
                        className="w-full sm:w-auto"
                        disabled={form.formState.isSubmitting || (!!location && !hasChanges)}
                    >
                        {form.formState.isSubmitting
                            ? "Verificando e salvando..."
                            : "Salvar localização"}
                    </Button>
                </fieldset>
            </form>

            {location && (
                <p className="rounded-lg bg-muted/55 p-3 text-sm whitespace-pre-wrap wrap-break-word text-muted-foreground">
                    Localização salva: {location.formattedAddress}
                </p>
            )}

            <GeoapifyAttribution />
        </section>
    );
}
