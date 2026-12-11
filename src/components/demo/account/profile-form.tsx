"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { updateDemoCustomerProfileAction } from "@/app/actions/demo/auth";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { updateCustomerProfileInputSchema, type UpdateCustomerProfileInput } from "@/schemas/auth";
import { useFormChanges } from "@/hooks/use-form-changes";

type Props = {
    contextId: string;
    userId: string;
    name: string;
    email: string;
};

export function DemoProfileForm({ contextId, userId, name, email }: Props) {
    const form = useForm<UpdateCustomerProfileInput>({
        resolver: zodResolver(updateCustomerProfileInputSchema),
        defaultValues: { name },
    });
    const hasChanges = useFormChanges(form, updateCustomerProfileInputSchema);

    async function onSubmit(values: UpdateCustomerProfileInput) {
        if (!hasChanges) return;
        try {
            await updateDemoCustomerProfileAction(contextId, userId, values);

            form.reset(values);
            toast.success("Nome atualizado.");
        } catch {
            toast.error("Não foi possível salvar. Atualize a página e tente novamente.");
        }
    }

    return (
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <fieldset disabled={form.formState.isSubmitting} className="space-y-4">
                <Field data-invalid={!!form.formState.errors.name}>
                    <FieldLabel htmlFor="profile-name">Nome completo</FieldLabel>

                    <Input
                        id="profile-name"
                        defaultValue={name}
                        autoComplete="name"
                        maxLength={100}
                        aria-invalid={!!form.formState.errors.name}
                        aria-describedby={
                            form.formState.errors.name ? "profile-name-error" : undefined
                        }
                        {...form.register("name")}
                    />

                    <FieldError id="profile-name-error">
                        {form.formState.errors.name?.message}
                    </FieldError>
                </Field>

                <Field>
                    <FieldLabel htmlFor="profile-email">E-mail</FieldLabel>
                    <Input
                        id="profile-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        readOnly
                        className="text-muted-foreground"
                    />
                </Field>

                <Button type="submit" className="w-full" disabled={!hasChanges}>
                    {form.formState.isSubmitting ? "Salvando..." : "Salvar alterações"}
                </Button>
            </fieldset>
        </form>
    );
}
