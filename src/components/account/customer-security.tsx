"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { changeCustomerPasswordAction } from "@/app/actions/customer-auth";
import { CustomerLoginVerification } from "@/components/account/customer-login-verification";
import { PasswordInput } from "@/components/forms/password-input";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import type { ContextType } from "@/generated/prisma/client";
import {
    changeCustomerPasswordInputSchema,
    type ChangeCustomerPasswordInput,
} from "@/schemas/auth";

const passwordFields = [
    {
        name: "currentPassword",
        label: "Senha atual",
        autoComplete: "current-password",
        placeholder: "Digite sua senha atual",
    },
    {
        name: "password",
        label: "Nova senha",
        autoComplete: "new-password",
        placeholder: "Digite a nova senha",
    },
    {
        name: "confirmPassword",
        label: "Confirme a nova senha",
        autoComplete: "new-password",
        placeholder: "Repita a nova senha",
    },
] as const;

type PasswordErrors = Partial<Record<keyof ChangeCustomerPasswordInput, string[]>>;

export function CustomerSecurity({
    type,
    contextId,
    userId,
    loginVerificationEnabled,
}: {
    type: ContextType;
    contextId: string;
    userId: string;
    loginVerificationEnabled: boolean;
}) {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [pending, setPending] = useState(false);
    const [errors, setErrors] = useState<PasswordErrors>({});
    const [message, setMessage] = useState("");
    const basePath = type === "DEMO" ? "/demo" : "";

    function closeForm() {
        setOpen(false);
        setErrors({});
        setMessage("");
    }

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending) return;
        setMessage("");

        const fields = new FormData(event.currentTarget);
        const input = changeCustomerPasswordInputSchema.safeParse({
            currentPassword: fields.get("currentPassword"),
            password: fields.get("password"),
            confirmPassword: fields.get("confirmPassword"),
        });
        if (!input.success) {
            setErrors(input.error.flatten().fieldErrors);
            return;
        }

        setErrors({});
        setPending(true);
        try {
            const result = await changeCustomerPasswordAction(type, contextId, userId, input.data);
            if (!result.ok) {
                if ("field" in result && result.field)
                    setErrors({ [result.field]: [result.message] });
                else setMessage(result.message);
                return;
            }

            closeForm();
            if (result.sessionRenewed) toast.success("Senha alterada com sucesso.");
            else {
                toast.success("Senha alterada. Entre com sua nova senha.");
                router.replace(basePath + "/login");
            }
            // A navegação pode ter guardado um redirecionamento da sessão anterior.
            router.refresh();
        } catch {
            setMessage("Não foi possível alterar a senha. Tente novamente.");
        } finally {
            setPending(false);
        }
    }

    return (
        <section className="section-card min-w-0 space-y-4 lg:col-start-1 lg:row-start-2">
            <h2 className="text-xl font-semibold">Segurança</h2>
            {!open && (
                <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => setOpen(true)}
                >
                    Alterar senha
                </Button>
            )}
            {open && (
                <form onSubmit={submit} noValidate>
                    <fieldset disabled={pending} className="space-y-4">
                        {passwordFields.map(({ name, label, autoComplete, placeholder }) => {
                            const id = "change-password-" + name;
                            const fieldErrors = errors[name] ?? [];
                            const hasErrors = fieldErrors.length > 0;

                            return (
                                <Field key={name} data-invalid={hasErrors}>
                                    <FieldLabel htmlFor={id}>{label}</FieldLabel>
                                    <PasswordInput
                                        id={id}
                                        name={name}
                                        autoComplete={autoComplete}
                                        maxLength={128}
                                        placeholder={placeholder}
                                        aria-invalid={hasErrors}
                                        aria-describedby={hasErrors ? id + "-error" : undefined}
                                    />
                                    <FieldError
                                        id={id + "-error"}
                                        errors={fieldErrors.map((message) => ({ message }))}
                                    />
                                </Field>
                            );
                        })}
                        <p className="text-sm text-muted-foreground">
                            Use pelo menos 8 caracteres, uma letra e um número. As outras sessões
                            serão encerradas.
                        </p>
                        <FieldError>{message}</FieldError>
                        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                            <Button type="submit">
                                {pending ? "Salvando..." : "Salvar nova senha"}
                            </Button>
                            <Button type="button" variant="outline" onClick={closeForm}>
                                Cancelar
                            </Button>
                        </div>
                    </fieldset>
                    <Link
                        href={basePath + "/recuperar-senha"}
                        className="mt-4 inline-block text-sm font-medium underline-offset-4 hover:underline"
                    >
                        Esqueci minha senha atual
                    </Link>
                </form>
            )}
            <CustomerLoginVerification
                type={type}
                contextId={contextId}
                userId={userId}
                enabled={loginVerificationEnabled}
            />
        </section>
    );
}
