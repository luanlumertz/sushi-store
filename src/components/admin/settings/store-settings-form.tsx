"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { storeSettingsInputSchema, type StoreSettingsInput } from "@/schemas/store-settings";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useState, type ReactNode } from "react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import { parseDecimalToInteger } from "@/utils/parse-decimal-to-integer";
import { toast } from "sonner";
import { useFormChanges } from "@/hooks/use-form-changes";

type Props = {
    settings: StoreSettingsInput;
    saveAction: (data: StoreSettingsInput) => Promise<void>;
    locationCard: ReactNode;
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

export function StoreSettingsForm({ settings, saveAction, locationCard }: Props) {
    const router = useRouter();
    const [saved, setSaved] = useState(false);
    const [deliveryTexts, setDeliveryTexts] = useState(() => getDeliveryTexts(settings));
    const form = useForm<StoreSettingsInput>({
        resolver: zodResolver(storeSettingsInputSchema),
        defaultValues: settings,
    });
    const hasChanges = useFormChanges(form, storeSettingsInputSchema);
    const { errors, isSubmitting, defaultValues } = form.formState;
    const isOpen = defaultValues?.isOpen ?? settings.isOpen;

    async function onSubmit(values: StoreSettingsInput) {
        if (!hasChanges) return;
        try {
            await saveAction(values);

            form.reset(values);
            setDeliveryTexts(getDeliveryTexts(values));
            setSaved(true);
            toast.success("Configurações atualizadas.");
            router.refresh();
        } catch {
            toast.error("Não foi possível salvar. Atualize a página e tente novamente.");
        }
    }

    return (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(240px,1fr)]">
            {locationCard}
            <form onSubmit={form.handleSubmit(onSubmit)} className="contents">
                <fieldset disabled={isSubmitting} className="contents">
                    <section
                        aria-labelledby="delivery-settings-title"
                        className="section-card min-w-0 space-y-4 lg:col-start-1 lg:row-start-2"
                    >
                        <div className="space-y-2">
                            <h2 id="delivery-settings-title" className="text-lg font-semibold">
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
                                                        parseDecimalToInteger(
                                                            text,
                                                            item.decimalPlaces,
                                                        ),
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

                    <div className="admin-sticky-panel min-w-0 space-y-5 lg:col-start-2 lg:row-span-2 lg:row-start-1">
                        <section className="section-card space-y-4">
                            <StatusBadge variant={isOpen ? "success" : "warning"}>
                                {isOpen ? "Restaurante aberto" : "Restaurante fechado"}
                            </StatusBadge>
                            <h2 className="text-lg font-semibold">Funcionamento</h2>
                            <Field data-invalid={!!errors.name}>
                                <FieldLabel htmlFor="settings-name">Nome do restaurante</FieldLabel>
                                <Input
                                    id="settings-name"
                                    maxLength={100}
                                    aria-invalid={!!errors.name}
                                    aria-describedby={
                                        errors.name ? "settings-name-error" : undefined
                                    }
                                    {...form.register("name")}
                                />
                                <FieldError id="settings-name-error">
                                    {errors.name?.message}
                                </FieldError>
                            </Field>

                            <Controller
                                name="isOpen"
                                control={form.control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel htmlFor="settings-open">
                                            Status do restaurante
                                        </FieldLabel>
                                        <Select
                                            value={field.value ? "open" : "closed"}
                                            onValueChange={(value) =>
                                                field.onChange(value === "open")
                                            }
                                            disabled={isSubmitting}
                                        >
                                            <SelectTrigger
                                                id="settings-open"
                                                ref={field.ref}
                                                onBlur={field.onBlur}
                                                aria-invalid={fieldState.invalid}
                                                aria-describedby={`settings-open-description${fieldState.error ? " settings-open-error" : ""}`}
                                                className="w-full"
                                            >
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent position="popper" align="start">
                                                <SelectItem value="open">Aberto</SelectItem>
                                                <SelectItem value="closed">Fechado</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FieldDescription id="settings-open-description">
                                            A abertura e o fechamento são manuais.
                                        </FieldDescription>
                                        <FieldError id="settings-open-error">
                                            {fieldState.error?.message}
                                        </FieldError>
                                    </Field>
                                )}
                            />

                            <Button
                                type="submit"
                                className="w-full"
                                disabled={isSubmitting || !hasChanges}
                            >
                                {isSubmitting ? "Salvando..." : "Salvar configurações"}
                            </Button>
                        </section>

                        {saved && !hasChanges && (
                            <div className="section-card space-y-3" role="status">
                                <StatusBadge variant="success">
                                    Configurações atualizadas
                                </StatusBadge>
                                <p className="text-sm text-muted-foreground">
                                    As novas tarifas valem para os próximos pedidos.
                                </p>
                            </div>
                        )}
                    </div>
                </fieldset>
            </form>
        </div>
    );
}
