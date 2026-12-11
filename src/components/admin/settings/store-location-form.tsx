"use client";

import { AddressFields } from "@/components/forms/address-fields";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import type { StoreSettingsSnapshot } from "@/services/store/store-settings";
import { addressSchema, type Address } from "@/schemas/address";
import { Button } from "@/components/ui/button";

import { GeoapifyAttribution } from "@/components/geoapify-attribution";
import { useFormChanges } from "@/hooks/use-form-changes";

type Props = {
    location: StoreSettingsSnapshot["location"];
    saveAction: (data: Address) => Promise<void>;
};

export function StoreLocationForm({ location, saveAction }: Props) {
    const router = useRouter();
    const parsedState = addressSchema.shape.state.safeParse(location?.state);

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
    const hasChanges = useFormChanges(form, addressSchema);

    async function onSubmit(values: Address) {
        if (location && !hasChanges) return;
        form.clearErrors("root");

        try {
            await saveAction(values);

            form.reset(values);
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
                <fieldset disabled={form.formState.isSubmitting} className="space-y-4">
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
