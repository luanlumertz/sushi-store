"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { checkoutCustomerSchema, checkoutFulfillmentTypeSchema } from "@/schemas/checkout";
import { useCheckoutStore } from "@/components/providers/context-stores-provider";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const formSchema = checkoutCustomerSchema.extend({
    fulfillmentType: checkoutFulfillmentTypeSchema,
});

type FormValues = z.infer<typeof formSchema>;

type Props = {
    suggestedName: string;
    deliveryMinimumMessage: string | null;
    onContinue: (values: FormValues) => void;
};

export function CheckoutCustomerForm({ suggestedName, deliveryMinimumMessage, onContinue }: Props) {
    const name = useCheckoutStore((state) => state.name);
    const fulfillmentType = useCheckoutStore((state) => state.fulfillmentType);
    const setName = useCheckoutStore((state) => state.setName);
    const setFulfillmentType = useCheckoutStore((state) => state.setFulfillmentType);

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            name: name || suggestedName,
            fulfillmentType: fulfillmentType ?? undefined,
        },
    });
    const selectedFulfillmentType = useWatch({ control: form.control, name: "fulfillmentType" });
    const deliveryBlocked = selectedFulfillmentType === "DELIVERY" && !!deliveryMinimumMessage;

    function onSubmit(values: FormValues) {
        if (values.fulfillmentType === "DELIVERY" && deliveryMinimumMessage) return;

        setName(values.name);
        setFulfillmentType(values.fulfillmentType);
        onContinue(values);
    }

    return (
        <form onSubmit={form.handleSubmit(onSubmit)} className="section-card min-w-0 space-y-4">
            <h2 className="text-xl font-semibold">Seus dados</h2>
            <Field data-invalid={!!form.formState.errors.name}>
                <FieldLabel htmlFor="checkout-customer-name">Seu nome</FieldLabel>

                <Input
                    id="checkout-customer-name"
                    autoComplete="name"
                    placeholder="Seu nome completo"
                    aria-invalid={!!form.formState.errors.name}
                    aria-describedby={
                        form.formState.errors.name ? "checkout-customer-name-error" : undefined
                    }
                    {...form.register("name")}
                />

                <FieldError id="checkout-customer-name-error">
                    {form.formState.errors.name?.message}
                </FieldError>
            </Field>

            <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Como deseja receber?</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                    {(
                        [
                            ["DELIVERY", "Entrega", "Frete calculado pelo endereço."],
                            ["PICKUP", "Retirada", "Retire no estabelecimento, sem frete."],
                        ] as const
                    ).map(([value, label, description]) => (
                        <label
                            key={value}
                            className="flex cursor-pointer items-start gap-3 rounded-lg border border-input p-3 has-checked:border-primary has-checked:bg-muted"
                        >
                            <input
                                type="radio"
                                value={value}
                                aria-invalid={!!form.formState.errors.fulfillmentType}
                                aria-describedby={
                                    form.formState.errors.fulfillmentType
                                        ? "checkout-fulfillment-type-error"
                                        : undefined
                                }
                                className="mt-0.5 size-4 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-ring"
                                {...form.register("fulfillmentType")}
                            />
                            <span className="min-w-0 space-y-1">
                                <span className="block font-medium">{label}</span>
                                <span className="block text-xs text-muted-foreground">
                                    {description}
                                </span>
                            </span>
                        </label>
                    ))}
                </div>

                <FieldError id="checkout-fulfillment-type-error">
                    {form.formState.errors.fulfillmentType?.message}
                </FieldError>
                {deliveryBlocked && (
                    <p
                        role="status"
                        className="rounded-lg bg-destructive-surface p-3 text-sm text-destructive"
                    >
                        {deliveryMinimumMessage}
                    </p>
                )}
            </fieldset>

            <Button type="submit" className="w-full" disabled={deliveryBlocked}>
                Continuar
            </Button>
        </form>
    );
}
