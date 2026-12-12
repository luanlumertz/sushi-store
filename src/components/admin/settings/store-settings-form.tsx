"use client";

import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import { useFormChanges } from "@/hooks/use-form-changes";
import { storeSettingsInputSchema, type StoreSettingsInput } from "@/schemas/store-settings";

type Props = {
    settings: StoreSettingsInput;
    saveAction: (data: StoreSettingsInput) => Promise<void>;
};

export function StoreSettingsForm({ settings, saveAction }: Props) {
    const router = useRouter();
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
            toast.success("Configurações atualizadas.");
            router.refresh();
        } catch {
            toast.error("Não foi possível salvar. Atualize a página e tente novamente.");
        }
    }

    return (
        <section className="admin-sticky-panel min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <form onSubmit={form.handleSubmit(onSubmit)} className="section-card">
                <fieldset disabled={isSubmitting} className="min-w-0 space-y-4">
                    <StatusBadge variant={isOpen ? "success" : "warning"}>
                        {isOpen ? "Restaurante aberto" : "Restaurante fechado"}
                    </StatusBadge>
                    <h2 className="text-lg font-semibold">Funcionamento</h2>
                    <Field data-invalid={!!errors.name}>
                        <FieldLabel htmlFor="settings-name">Nome do restaurante</FieldLabel>
                        <Input
                            id="settings-name"
                            maxLength={100}
                            placeholder="Ex.: Sushi Store"
                            aria-invalid={!!errors.name}
                            aria-describedby={errors.name ? "settings-name-error" : undefined}
                            {...form.register("name")}
                        />
                        <FieldError id="settings-name-error">{errors.name?.message}</FieldError>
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
                                    onValueChange={(value) => field.onChange(value === "open")}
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

                    <Button type="submit" className="w-full" disabled={isSubmitting || !hasChanges}>
                        {isSubmitting ? "Salvando..." : "Salvar configurações"}
                    </Button>
                </fieldset>
            </form>
        </section>
    );
}
