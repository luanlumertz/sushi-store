"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
    requestPasswordRecoveryAction,
    resendCustomerCodeAction,
    submitCustomerCodeAction,
    updateRecoveredPasswordAction,
} from "@/app/actions/customer-email";
import { CustomerAccountEntry } from "@/components/account/account-entry";
import { EmailCodeForm, type EmailCodeDetails } from "@/components/account/email-code-form";
import { EmailFlowLayout } from "@/components/account/email-flow-layout";
import { PasswordInput } from "@/components/forms/password-input";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { ContextType } from "@/generated/prisma/client";
import { emailSchema, newPasswordInputSchema } from "@/schemas/auth";

export function PasswordRecoveryForm({
    type,
    contextId,
}: {
    type: ContextType;
    contextId: string;
}) {
    const router = useRouter();
    const [request, setRequest] = useState<{ email: string; details: EmailCodeDetails } | null>(
        null,
    );
    const [resetToken, setResetToken] = useState<string | null>(null);
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [pending, setPending] = useState(false);
    const [passwordErrors, setPasswordErrors] = useState<{
        password: string[];
        confirmPassword: string[];
    }>({
        password: [],
        confirmPassword: [],
    });

    useEffect(() => {
        if (!request) return;

        function restartAfterRestore(event: PageTransitionEvent) {
            if (!event.persisted) return;
            setResetToken(null);
            setRequest(null);
            setEmail("");
            setMessage("");
        }
        window.addEventListener("pageshow", restartAfterRestore);
        return () => window.removeEventListener("pageshow", restartAfterRestore);
    }, [request]);

    const isDemo = type === "DEMO";
    const login = isDemo ? "/demo/login" : "/login";
    const back = (
        <Button type="button" variant="outline" className="w-full" onClick={() => router.back()}>
            Voltar
        </Button>
    );

    async function requestCode(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setMessage("");
        const result = emailSchema.safeParse(email);
        if (!result.success) {
            setMessage(result.error.issues[0].message);
            return;
        }
        setPending(true);
        try {
            const response = await requestPasswordRecoveryAction(type, contextId, result.data);
            if (!response.ok) {
                setMessage(response.message);
                return;
            }
            setRequest({
                email: result.data,
                details: {
                    ...response.value,
                    resendAt:
                        response.value.resendAt ?? new Date(Date.now() + 60_000).toISOString(),
                },
            });
        } catch {
            setMessage("Não foi possível solicitar o código. Tente novamente.");
        } finally {
            setPending(false);
        }
    }

    async function savePassword(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!resetToken) return;
        setMessage("");
        const fields = new FormData(event.currentTarget);
        const result = newPasswordInputSchema.safeParse({
            password: fields.get("password"),
            confirmPassword: fields.get("confirmPassword"),
        });
        if (!result.success) {
            const errors = result.error.flatten().fieldErrors;
            setPasswordErrors({
                password: errors.password ?? [],
                confirmPassword: errors.confirmPassword ?? [],
            });
            return;
        }
        setPasswordErrors({ password: [], confirmPassword: [] });
        setPending(true);
        try {
            const response = await updateRecoveredPasswordAction(
                type,
                contextId,
                resetToken,
                result.data,
            );
            if (response.ok) {
                toast.success("Senha atualizada. Entre com sua nova senha.");
                router.replace(login);
            } else {
                setMessage(response.message);
            }
        } catch {
            setMessage("Não foi possível salvar a nova senha. Tente novamente.");
        } finally {
            setPending(false);
        }
    }

    if (!request) {
        return (
            <CustomerAccountEntry
                type={type}
                title="Esqueceu sua senha?"
                description="Vamos ajudar você a recuperar o acesso à sua conta."
                formTitle="Recuperar acesso"
            >
                <form onSubmit={requestCode} className="space-y-4" noValidate>
                    <p className="text-sm text-muted-foreground">
                        Se houver uma conta com esse e-mail, enviaremos um código de recuperação.
                    </p>
                    <Field data-invalid={Boolean(message)}>
                        <FieldLabel htmlFor="recovery-email">E-mail</FieldLabel>
                        <Input
                            id="recovery-email"
                            type="email"
                            autoComplete="email"
                            placeholder="nome@example.com"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            aria-describedby={message ? "recovery-email-error" : undefined}
                        />
                        <FieldError id="recovery-email-error">{message}</FieldError>
                    </Field>
                    <Button type="submit" className="w-full" disabled={pending}>
                        Enviar código
                    </Button>
                </form>
                {back}
            </CustomerAccountEntry>
        );
    }

    if (!resetToken) {
        return (
            <EmailFlowLayout
                title={isDemo ? "Código de recuperação" : "Confira seu e-mail"}
                description={
                    <>
                        {isDemo
                            ? "E-mail informado "
                            : "Se houver uma conta cadastrada, enviaremos o código para "}
                        <strong className="font-semibold wrap-anywhere text-foreground">
                            {request.email}
                        </strong>
                        .
                    </>
                }
                aside={
                    <>
                        <h2 className="text-xl font-semibold">Não encontrou o código?</h2>
                        <p className="text-sm text-muted-foreground">
                            {isDemo ? (
                                "Se o e-mail estiver cadastrado na Demo, o código aparece nesta página."
                            ) : (
                                <>
                                    Confira também a pasta de{" "}
                                    <strong>spam ou lixo eletrônico</strong>. Se precisar, selecione
                                    Reenviar código.
                                </>
                            )}
                        </p>
                    </>
                }
            >
                <h2 className="text-xl font-semibold">Código de recuperação</h2>
                <EmailCodeForm
                    confirmLabel="Validar código"
                    submitCode={(code) =>
                        submitCustomerCodeAction(type, contextId, "PASSWORD_RESET", code)
                    }
                    resendCode={() => resendCustomerCodeAction(type, contextId, "PASSWORD_RESET")}
                    details={request.details}
                    codeHint="O código vale por até 10 minutos. Se pedir outro, use o mais recente."
                    onConfirmed={(token) => {
                        if (token) setResetToken(token);
                    }}
                >
                    <Button
                        type="button"
                        variant="ghost"
                        className="w-full"
                        onClick={() => {
                            setRequest(null);
                            setEmail("");
                        }}
                    >
                        Usar outro e-mail
                    </Button>
                    {back}
                </EmailCodeForm>
            </EmailFlowLayout>
        );
    }

    return (
        <EmailFlowLayout
            title="Defina uma nova senha"
            description="Escolha uma senha para voltar a acessar sua conta."
            aside={
                <>
                    <h2 className="text-xl font-semibold">Acesso à conta</h2>
                    <p className="text-sm text-muted-foreground">
                        Após salvar, use a nova senha para entrar.
                    </p>
                </>
            }
        >
            <h2 className="text-xl font-semibold">Proteger minha conta</h2>
            <form onSubmit={savePassword} className="space-y-4">
                {(["password", "confirmPassword"] as const).map((field) => {
                    const id = "recovery-" + field;
                    const label = field === "password" ? "Nova senha" : "Confirmar nova senha";
                    const errors = passwordErrors[field];
                    return (
                        <Field key={field} data-invalid={errors.length > 0}>
                            <FieldLabel htmlFor={id}>{label}</FieldLabel>
                            <PasswordInput
                                id={id}
                                name={field}
                                type="password"
                                autoComplete="new-password"
                                placeholder={label}
                                aria-invalid={errors.length > 0}
                                aria-describedby={errors.length > 0 ? id + "-error" : undefined}
                            />
                            <FieldError
                                id={id + "-error"}
                                errors={errors.map((error) => ({ message: error }))}
                            />
                        </Field>
                    );
                })}
                <p className="text-sm text-muted-foreground">
                    Pelo menos 8 caracteres, uma letra e um número.
                </p>
                <FieldError>{message}</FieldError>
                <Button type="submit" className="w-full" disabled={pending}>
                    Salvar nova senha
                </Button>
                {back}
            </form>
        </EmailFlowLayout>
    );
}
