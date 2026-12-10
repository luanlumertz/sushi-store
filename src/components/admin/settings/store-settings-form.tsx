"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { storeSettingsInputSchema, type StoreSettingsInput } from "@/schemas/store-settings";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useState } from "react";
import { parseDecimalToInteger } from "@/utils/parse-decimal-to-integer";
import { toast } from "sonner";
import { useFormChanges } from "@/hooks/use-form-changes";

type Props = {
    settings: StoreSettingsInput;
    saveAction: (data: StoreSettingsInput) => Promise<void>;
};

const deliveryFields = [
    {
        name: "deliveryBaseFeeInCents",
        label: "Tarifa base da entrega (R$)",
        description: "Valor fixo da entrega, antes do adicional por distância.",
        decimalPlaces: 2,
        placeholder: "Ex.: 6,00",
    },
    {
        name: "deliveryIncludedDistanceInMeters",
        label: "Distância incluída na tarifa base (km)",
        description: "Até esta distância, a entrega custa somente a tarifa base.",
        decimalPlaces: 3,
        placeholder: "Ex.: 3",
    },
    {
        name: "deliveryExtraFeePerKmInCents",
        label: "Adicional por km excedente (R$)",
        description: "Cada km iniciado além da distância incluída é cobrado integralmente.",
        decimalPlaces: 2,
        placeholder: "Ex.: 2,00",
    },
    {
        name: "deliveryMaxDistanceInMeters",
        label: "Distância máxima de entrega (km)",
        description: "Limite pela distância da rota. Endereços além desse alcance são recusados.",
        decimalPlaces: 3,
        placeholder: "Ex.: 10",
    },
] as const;

function getDeliveryTexts(settings: StoreSettingsInput) {
    return {
        deliveryBaseFeeInCents: (settings.deliveryBaseFeeInCents / 100)
            .toFixed(2)
            .replace(".", ","),
        deliveryIncludedDistanceInMeters: String(
            settings.deliveryIncludedDistanceInMeters / 1000,
        ).replace(".", ","),
        deliveryExtraFeePerKmInCents: (settings.deliveryExtraFeePerKmInCents / 100)
            .toFixed(2)
            .replace(".", ","),
        deliveryMaxDistanceInMeters: String(settings.deliveryMaxDistanceInMeters / 1000).replace(
            ".",
            ",",
        ),
    };
}

export function StoreSettingsForm({ settings, saveAction }: Props) {
    const router = useRouter();
    const [deliveryTexts, setDeliveryTexts] = useState(() => getDeliveryTexts(settings));
    const form = useForm<StoreSettingsInput>({
        resolver: zodResolver(storeSettingsInputSchema),
        defaultValues: settings,
    });
    const hasChanges = useFormChanges(form, storeSettingsInputSchema);

    async function onSubmit(values: StoreSettingsInput) {
        if (!hasChanges) return;
        try {
            await saveAction(values);

            form.reset(values);
            setDeliveryTexts(getDeliveryTexts(values));
            toast.success("Configurações atualizadas.");
            router.refresh();
        } catch {
            toast.error("Não foi possível salvar. Atualize a página e tente novamente.");
        }
    }

    return (
        <form onSubmit={form.handleSubmit(onSubmit)}>
            <fieldset disabled={form.formState.isSubmitting} className="space-y-4">
                <Field data-invalid={!!form.formState.errors.name}>
                    <FieldLabel htmlFor="settings-name">Nome do restaurante</FieldLabel>

                    <Input
                        id="settings-name"
                        maxLength={100}
                        aria-invalid={!!form.formState.errors.name}
                        aria-describedby={
                            form.formState.errors.name ? "settings-name-error" : undefined
                        }
                        {...form.register("name")}
                    />

                    <FieldError id="settings-name-error">
                        {form.formState.errors.name?.message}
                    </FieldError>
                </Field>

                <Field data-invalid={!!form.formState.errors.isOpen}>
                    <div className="flex items-center gap-2">
                        <input
                            id="settings-open"
                            type="checkbox"
                            className="size-4 accent-primary"
                            aria-invalid={!!form.formState.errors.isOpen}
                            aria-describedby={
                                form.formState.errors.isOpen ? "settings-open-error" : undefined
                            }
                            {...form.register("isOpen")}
                        />

                        <FieldLabel htmlFor="settings-open">Restaurante aberto</FieldLabel>
                    </div>

                    <FieldError id="settings-open-error">
                        {form.formState.errors.isOpen?.message}
                    </FieldError>
                </Field>

                <section aria-labelledby="delivery-settings-title" className="space-y-4">
                    <div className="space-y-1">
                        <h2 id="delivery-settings-title" className="text-xl font-semibold">
                            Entrega
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Informe as distâncias em quilômetros, com até três casas decimais.
                            Pedidos já criados mantêm o frete registrado.
                        </p>
                    </div>

                    {deliveryFields.map((item) => (
                        <Controller
                            key={item.name}
                            name={item.name}
                            control={form.control}
                            render={({ field, fieldState }) => {
                                const id = `settings-${item.name}`;
                                return (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel htmlFor={id}>{item.label}</FieldLabel>
                                        <Input
                                            id={id}
                                            name={field.name}
                                            ref={field.ref}
                                            type="text"
                                            inputMode="decimal"
                                            placeholder={item.placeholder}
                                            value={deliveryTexts[item.name]}
                                            onBlur={field.onBlur}
                                            onChange={(event) => {
                                                const text = event.target.value;
                                                setDeliveryTexts((current) => ({
                                                    ...current,
                                                    [item.name]: text,
                                                }));
                                                field.onChange(
                                                    parseDecimalToInteger(text, item.decimalPlaces),
                                                );
                                            }}
                                            aria-invalid={fieldState.invalid}
                                            aria-describedby={`${id}-description${fieldState.error ? ` ${id}-error` : ""}`}
                                        />
                                        <FieldDescription id={`${id}-description`}>
                                            {item.description}
                                        </FieldDescription>
                                        <FieldError id={`${id}-error`}>
                                            {fieldState.error?.message}
                                        </FieldError>
                                    </Field>
                                );
                            }}
                        />
                    ))}
                </section>

                <Button type="submit" disabled={!hasChanges}>
                    {form.formState.isSubmitting ? "Salvando..." : "Salvar configurações"}
                </Button>
            </fieldset>
        </form>
    );
}
