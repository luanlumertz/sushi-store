"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { resendLoginCodeAction, submitLoginCodeAction } from "@/app/actions/login-verification";
import { EmailCodeForm, type EmailCodeDetails } from "@/components/account/email-code-form";
import { Button } from "@/components/ui/button";
import { loginFlows } from "@/lib/auth/login-flow";
import type { LoginFlow } from "@/schemas/auth";

export function LoginVerificationForm({
    flow,
    contextId,
    details,
}: {
    flow: LoginFlow;
    contextId: string;
    details: EmailCodeDetails;
}) {
    const router = useRouter();
    const { login, home } = loginFlows[flow];

    return (
        <EmailCodeForm
            details={details}
            confirmLabel="Confirmar e entrar"
            codeHint="O código vale por até 10 minutos. Se pedir outro, use o mais recente."
            submitCode={(code) => submitLoginCodeAction(flow, contextId, code)}
            resendCode={() => resendLoginCodeAction(flow, contextId)}
            onConfirmed={() => {
                router.replace(home);
                router.refresh();
            }}
        >
            <Button asChild variant="ghost" className="w-full">
                <Link href={login}>Voltar para entrar</Link>
            </Button>
        </EmailCodeForm>
    );
}
