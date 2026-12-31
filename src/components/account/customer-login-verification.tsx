"use client";

import { useId, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { setCustomerLoginVerificationAction } from "@/app/actions/customer-auth";
import { PasswordInput } from "@/components/forms/password-input";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import type { ContextType } from "@/generated/prisma/client";

export function CustomerLoginVerification({
    type,
    contextId,
    userId,
    enabled,
}: {
    type: ContextType;
    contextId: string;
    userId: string;
    enabled: boolean;
}) {
    const inputId = useId();
    const [open, setOpen] = useState(false);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const label = enabled ? "Desativar verificação" : "Ativar verificação";

    function close() {
        setOpen(false);
        setError("");
    }

    async function update(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending) return;
        const password = new FormData(event.currentTarget).get("password");
        setPending(true);
        setError("");
        try {
            const result = await setCustomerLoginVerificationAction(type, contextId, userId, {
                enabled: !enabled,
                password,
            });
            if (!result.ok) {
                setError(result.message);
                return;
            }
            close();
            toast.success(
                result.enabled
                    ? "Verificação em duas etapas ativada."
                    : "Verificação em duas etapas desativada.",
            );
        } catch {
            setError("Não foi possível salvar a preferência. Tente novamente.");
        } finally {
            setPending(false);
        }
    }

    return (
        <div className="space-y-3 border-t pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-medium">Verificação em duas etapas</h3>
                <span className="rounded-md bg-muted px-2 py-1 text-xs font-medium">
                    {enabled ? "Ativada" : "Desativada"}
                </span>
            </div>
            <p className="text-sm text-muted-foreground">
                {type === "DEMO"
                    ? "Peça um código de demonstração ao entrar na sua conta."
                    : "Receba um código por e-mail ao entrar na sua conta."}
            </p>
            {open ? (
                <form onSubmit={update}>
                    <fieldset className="space-y-3" disabled={pending}>
                        <Field data-invalid={Boolean(error)}>
                            <FieldLabel htmlFor={inputId}>Confirme sua senha atual</FieldLabel>
                            <PasswordInput
                                id={inputId}
                                name="password"
                                autoComplete="current-password"
                                placeholder="Digite sua senha atual"
                                maxLength={128}
                                required
                                aria-invalid={Boolean(error)}
                                aria-describedby={error ? inputId + "-error" : undefined}
                            />
                            <FieldError id={inputId + "-error"} role="alert">
                                {error}
                            </FieldError>
                        </Field>
                        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                            <Button type="submit">{pending ? "Salvando..." : label}</Button>
                            <Button type="button" variant="outline" onClick={close}>
                                Cancelar
                            </Button>
                        </div>
                    </fieldset>
                </form>
            ) : (
                <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => setOpen(true)}
                >
                    {label}
                </Button>
            )}
        </div>
    );
}
