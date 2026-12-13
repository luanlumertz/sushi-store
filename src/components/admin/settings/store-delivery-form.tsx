"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useFormChanges } from "@/hooks/use-form-changes";
import { deliverySettingsInputSchema, type DeliverySettingsInput } from "@/schemas/store-settings";
import { formatCurrency } from "@/utils/format-currency";
import { parseDecimalToInteger } from "@/utils/parse-decimal-to-integer";

type Props = {
    settings: DeliverySettingsInput;
    saveAction: (data: DeliverySettingsInput) => Promise<void>;
};

const distanceFormatter = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 });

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
    {
        name: "deliveryMinimumSubtotalInCents",
        label: "Pedido mínimo para entrega (R$)",
        description: "Subtotal dos produtos, antes do frete. Use 0 para entrega sem mínimo.",
        decimalPlaces: 2,
        placeholder: "Ex.: 20,00",
    },
] as const;

function getDeliveryTexts(settings: DeliverySettingsInput) {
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
        deliveryMinimumSubtotalInCents: (settings.deliveryMinimumSubtotalInCents / 100)
            .toFixed(2)
            .replace(".", ","),
    };
}

export function StoreDeliveryForm({ settings, saveAction }: Props) {
    const router = useRouter();
    const [deliveryTexts, setDeliveryTexts] = useState(() => getDeliveryTexts(settings));
    const form = useForm<DeliverySettingsInput>({
        resolver: zodResolver(deliverySettingsInputSchema),
        defaultValues: settings,
    });
    const hasChanges = useFormChanges(form, deliverySettingsInputSchema);
    const { isSubmitting } = form.formState;

    async function onSubmit(values: DeliverySettingsInput) {
        if (!hasChanges) return;
        try {
            await saveAction(values);
            form.reset(values);
            setDeliveryTexts(getDeliveryTexts(values));
            toast.success("Configurações de entrega atualizadas.");
            router.refresh();
        } catch {
            toast.error("Não foi possível salvar a entrega. Tente novamente.");
        }
    }

    return (
        <section
            aria-labelledby="delivery-settings-title"
            className="section-card min-w-0 space-y-4 lg:col-start-1 lg:row-start-2"
        >
            <div className="space-y-2">
                <h2 id="delivery-settings-title" className="text-lg font-semibold">
                    Entrega
                </h2>
                <p className="text-sm text-muted-foreground">
                    Informe as distâncias em quilômetros, com até três casas decimais. Pedidos já
                    criados mantêm o frete registrado.
                </p>
            </div>
            <form onSubmit={form.handleSubmit(onSubmit)}>
                <fieldset disabled={isSubmitting} className="min-w-0 space-y-4">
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
                    <Button
                        type="submit"
                        className="w-full sm:w-auto"
                        disabled={isSubmitting || !hasChanges}
                    >
                        {isSubmitting ? "Salvando..." : "Salvar entrega"}
                    </Button>
                </fieldset>
            </form>
            <p role="status" className="rounded-lg bg-muted/55 p-3 text-sm text-muted-foreground">
                <strong className="font-medium text-foreground">Entrega salva:</strong>{" "}
                {formatCurrency(settings.deliveryBaseFeeInCents)} de tarifa base com{" "}
                {distanceFormatter.format(settings.deliveryIncludedDistanceInMeters / 1000)} km
                incluídos
                {" · "}
                {formatCurrency(settings.deliveryExtraFeePerKmInCents)} por km excedente
                {" · "}Alcance de{" "}
                {distanceFormatter.format(settings.deliveryMaxDistanceInMeters / 1000)} km
                {" · "}
                {settings.deliveryMinimumSubtotalInCents > 0
                    ? `Mínimo de ${formatCurrency(settings.deliveryMinimumSubtotalInCents)}`
                    : "Sem pedido mínimo"}
                .
            </p>
        </section>
    );
}
