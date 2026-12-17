"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
    requestPasswordRecoveryAction,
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
    initialStep,
    initialDetails,
}: {
    type: ContextType;
    contextId: string;
    initialStep: "email" | "code";
    initialDetails: EmailCodeDetails;
}) {
    const router = useRouter();
    const [step, setStep] = useState(initialStep);
    const [resetToken, setResetToken] = useState<string | null>(null);
    const [details, setDetails] = useState(initialDetails);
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
        if (!resetToken) return;

        function restartAfterRestore(event: PageTransitionEvent) {
            if (!event.persisted) return;
            setResetToken(null);
            setStep("email");
            setEmail("");
            setMessage("");
        }
        window.addEventListener("pageshow", restartAfterRestore);
        return () => window.removeEventListener("pageshow", restartAfterRestore);
    }, [resetToken]);

    const login = type === "DEMO" ? "/demo/login" : "/login";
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
            setDetails({
                ...response.value,
                resendAt: response.value.resendAt ?? new Date(Date.now() + 60_000).toISOString(),
            });
            setStep("code");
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

    if (!resetToken && step === "email") {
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
                title={type === "DEMO" ? "Código de recuperação" : "Confira seu e-mail"}
                description="Você está a um passo de recuperar o acesso."
                aside={
                    <>
                        <h2 className="text-xl font-semibold">Precisa de ajuda?</h2>
                        <p className="text-sm text-muted-foreground">
                            {type === "DEMO"
                                ? "Use o código simulado mostrado no formulário."
                                : "Confira também a pasta de spam. Nunca pedimos sua senha por e-mail."}
                        </p>
                    </>
                }
            >
                <h2 className="text-xl font-semibold">Instruções de recuperação</h2>
                <p className="text-sm text-muted-foreground">
                    {type === "DEMO"
                        ? "Se houver uma conta nessa demonstração, o código estará disponível nesta página."
                        : "Se o e-mail estiver cadastrado, você receberá um código."}
                </p>
                <EmailCodeForm
                    type={type}
                    contextId={contextId}
                    purpose="PASSWORD_RESET"
                    details={details}
                    onConfirmed={(token) => {
                        if (token) setResetToken(token);
                    }}
                >
                    <Button
                        type="button"
                        variant="ghost"
                        className="w-full"
                        onClick={() => setStep("email")}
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
