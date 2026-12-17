"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { loginCustomerAction } from "@/app/actions/customer-auth";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/forms/password-input";
import { loginInputSchema, type LoginInput } from "@/schemas/auth";
import {
    clearCustomerAuthDraft,
    readCustomerAuthDraft,
    saveCustomerAuthDraft,
} from "@/utils/customer-auth-draft";

import type { ContextType } from "@/generated/prisma/client";

type Props = {
    type: ContextType;
    contextId: string;
};

const fields = [
    {
        name: "email",
        label: "E-mail",
        type: "email",
        autoComplete: "username",
        placeholder: "nome@example.com",
    },
    {
        name: "password",
        label: "Senha",
        type: "password",
        autoComplete: "current-password",
        placeholder: "Digite sua senha",
    },
] as const;

export function CustomerLoginForm({ type, contextId }: Props) {
    const router = useRouter();

    const form = useForm<LoginInput>({
        resolver: zodResolver(loginInputSchema),
        defaultValues: {
            email: "",
            password: "",
        },
    });
    const { resetField, subscribe } = form;

    useEffect(() => {
        const draft = readCustomerAuthDraft("login", contextId);
        if (draft) resetField("email", { defaultValue: draft.email });
        return subscribe({
            name: "email",
            exact: true,
            formState: { values: true },
            callback: ({ values }) =>
                saveCustomerAuthDraft("login", contextId, { email: values.email }),
        });
    }, [contextId, resetField, subscribe]);

    async function onSubmit(values: LoginInput) {
        try {
            const result = await loginCustomerAction(type, contextId, values);

            if (!result.success) {
                toast.error(result.message);
                return;
            }

            form.reset();
            clearCustomerAuthDraft("login", contextId);
            if (result.confirmationPath) {
                router.replace(result.confirmationPath);
                return;
            }
            toast.success("Login realizado.");
            router.replace(type === "STORE" ? "/conta" : "/demo");
            router.refresh();
        } catch {
            toast.error("Não foi possível entrar. Tente novamente.");
        }
    }

    return (
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <fieldset disabled={form.formState.isSubmitting} className="space-y-4">
                {fields.map((field) => {
                    const id = `login-${field.name}`;
                    const error = form.formState.errors[field.name];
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

                            <FieldError id={`${id}-error`}>{error?.message}</FieldError>
                        </Field>
                    );
                })}

                <Button type="submit" className="w-full">
                    {form.formState.isSubmitting ? "Entrando..." : "Entrar"}
                </Button>
            </fieldset>
        </form>
    );
}
