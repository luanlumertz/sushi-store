"use client";

import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { resendCustomerCodeAction, submitCustomerCodeAction } from "@/app/actions/customer-email";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { ContextType } from "@/generated/prisma/client";
import type { CustomerEmailPurpose, customerEmailState } from "@/services/customers/customer-email";

export type EmailCodeDetails = ReturnType<typeof customerEmailState>;

type Props = {
    type: ContextType;
    contextId: string;
    purpose: CustomerEmailPurpose;
    details: EmailCodeDetails;
    codeHint?: string;
    onConfirmed: (resetToken?: string) => void;
    children?: ReactNode;
};

const confirmLabels = {
    CUSTOMER_REGISTRATION: "Confirmar e criar conta",
    EMAIL_VERIFICATION: "Confirmar e-mail",
    PASSWORD_RESET: "Validar código",
} satisfies Record<CustomerEmailPurpose, string>;

export function EmailCodeForm({
    type,
    contextId,
    purpose,
    details,
    codeHint,
    onConfirmed,
    children,
}: Props) {
    const inputId = useId();
    const [code, setCode] = useState("");
    const [demoCode, setDemoCode] = useState(details.demoCode);
    const [resendAt, setResendAt] = useState(details.resendAt);
    const [seconds, setSeconds] = useState(0);
    const [pending, setPending] = useState(false);
    const [message, setMessage] = useState("");
    const [status, setStatus] = useState("");

    useEffect(() => {
        if (!resendAt) return;
        const deadline = new Date(resendAt).getTime();
        const update = () => setSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
        update();
        const interval = window.setInterval(update, 1000);
        return () => window.clearInterval(interval);
    }, [resendAt]);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setMessage("");
        setStatus("");
        setPending(true);
        try {
            const result = await submitCustomerCodeAction(type, contextId, purpose, code);
            if (result.ok) onConfirmed(result.value);
            else setMessage(result.message);
        } catch {
            setMessage("Não foi possível validar o código. Tente novamente.");
        } finally {
            setPending(false);
        }
    }

    async function resend() {
        setMessage("");
        setStatus("");
        setPending(true);
        try {
            const result = await resendCustomerCodeAction(type, contextId, purpose);
            if (!result.ok) {
                setMessage(result.message);
                return;
            }
            setCode("");
            setDemoCode(result.value.demoCode);
            setResendAt(result.value.resendAt ?? new Date(Date.now() + 60_000).toISOString());
            setStatus("Confira o código mais recente.");
        } catch {
            setMessage("Não foi possível reenviar. Tente novamente.");
        } finally {
            setPending(false);
        }
    }

    return (
        <form className="space-y-4" onSubmit={submit}>
            {demoCode && (
                <p className="rounded-lg bg-muted p-3 text-sm">
                    Código da demonstração <strong className="ml-1 font-mono">{demoCode}</strong>
                </p>
            )}
            <Field data-invalid={Boolean(message)}>
                <FieldLabel htmlFor={inputId}>Código de seis dígitos</FieldLabel>
                <Input
                    id={inputId}
                    value={code}
                    onChange={(event) =>
                        setCode(event.target.value.replace(/[^0-9]/g, "").slice(0, 6))
                    }
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="000000"
                    aria-invalid={Boolean(message)}
                    aria-describedby={
                        [codeHint && inputId + "-hint", message && inputId + "-error"]
                            .filter(Boolean)
                            .join(" ") || undefined
                    }
                />
                {codeHint && <FieldDescription id={inputId + "-hint"}>{codeHint}</FieldDescription>}
                <FieldError id={inputId + "-error"}>{message}</FieldError>
            </Field>
            {status && (
                <p role="status" className="text-sm text-muted-foreground">
                    {status}
                </p>
            )}
            <Button type="submit" className="w-full" disabled={pending || code.length !== 6}>
                {confirmLabels[purpose]}
            </Button>
            <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={pending || seconds > 0}
                onClick={resend}
            >
                {seconds > 0 ? `Reenviar em ${seconds}s` : "Reenviar código"}
            </Button>
            {children}
        </form>
    );
}
