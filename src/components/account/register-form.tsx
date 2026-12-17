"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { beginCustomerRegistrationAction } from "@/app/actions/customer-email";
import type { CustomerEmailConfirmationDetails } from "@/services/customers/customer-email";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/forms/password-input";
import { registerCustomerInputSchema, type RegisterCustomerInput } from "@/schemas/auth";
import { readCustomerAuthDraft, saveCustomerAuthDraft } from "@/utils/customer-auth-draft";

import type { ContextType } from "@/generated/prisma/client";

type Props = {
    type: ContextType;
    contextId: string;
    onRegistered: (details: CustomerEmailConfirmationDetails) => void;
};

const fields = [
    {
        name: "name",
        label: "Nome completo",
        type: "text",
        autoComplete: "name",
        placeholder: "Seu nome completo",
    },
    {
        name: "email",
        label: "E-mail",
        type: "email",
        autoComplete: "email",
        placeholder: "nome@example.com",
    },
    {
        name: "password",
        label: "Senha",
        type: "password",
        autoComplete: "new-password",
        placeholder: "Crie uma senha",
    },
    {
        name: "confirmPassword",
        label: "Confirmar senha",
        type: "password",
        autoComplete: "new-password",
        placeholder: "Digite a senha novamente",
    },
] as const;

export function CustomerRegisterForm({ type, contextId, onRegistered }: Props) {
    const form = useForm<RegisterCustomerInput>({
        resolver: zodResolver(registerCustomerInputSchema),
        criteriaMode: "all",
        defaultValues: {
            name: "",
            email: "",
            password: "",
            confirmPassword: "",
        },
    });
    const { resetField, subscribe } = form;

    useEffect(() => {
        const draft = readCustomerAuthDraft("cadastro", contextId);
        if (draft) {
            resetField("name", { defaultValue: draft.name ?? "" });
            resetField("email", { defaultValue: draft.email });
        }
        return subscribe({
            name: ["name", "email"],
            exact: true,
            formState: { values: true },
            callback: ({ values }) =>
                saveCustomerAuthDraft("cadastro", contextId, {
                    name: values.name,
                    email: values.email,
                }),
        });
    }, [contextId, resetField, subscribe]);

    async function onSubmit(values: RegisterCustomerInput) {
        try {
            const result = await beginCustomerRegistrationAction(type, contextId, values);
            if (result.ok) onRegistered(result.value);
            else toast.error(result.message);
        } catch {
            toast.error("Não foi possível criar a conta. Confira os dados e tente novamente.");
        }
    }

    return (
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <fieldset disabled={form.formState.isSubmitting} className="space-y-4">
                {fields.map((field) => {
                    const id = `register-${field.name}`;
                    const error = form.formState.errors[field.name];
                    const messages = Object.values(error?.types ?? {})
                        .flat()
                        .filter((message) => typeof message === "string");
                    const Control = field.type === "password" ? PasswordInput : Input;

                    return (
                        <Field key={field.name} data-invalid={!!error}>
                            <FieldLabel htmlFor={id}>{field.label}</FieldLabel>

                            <Control
                                id={id}
                                type={field.type}
                                autoComplete={field.autoComplete}
                                placeholder={field.placeholder}
                                aria-invalid={!!error}
                                aria-describedby={error ? `${id}-error` : undefined}
                                {...form.register(field.name)}
                            />

                            <FieldError
                                id={`${id}-error`}
                                errors={
                                    messages.length
                                        ? messages.map((message) => ({ message }))
                                        : [error]
                                }
                            />
                        </Field>
                    );
                })}

                <p className="text-sm text-muted-foreground">
                    Use ao menos 8 caracteres, com pelo menos uma letra e um número.
                </p>

                <Button type="submit" className="w-full">
                    {form.formState.isSubmitting ? "Criando conta..." : "Criar conta"}
                </Button>
            </fieldset>
        </form>
    );
}
