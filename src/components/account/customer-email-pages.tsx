import Link from "next/link";
import { redirect } from "next/navigation";
import { EmailConfirmation } from "@/components/account/email-confirmation";
import { PasswordRecoveryForm } from "@/components/account/password-recovery-form";
import { Button } from "@/components/ui/button";
import type { ContextType } from "@/generated/prisma/client";
import { getCustomerContext } from "@/lib/auth/customer-context";
import { readEmailChallengeCookie } from "@/lib/auth/email-challenge-cookie";
import {
    customerEmailConfirmationState,
    customerEmailState,
    getCustomerEmailChallenge,
} from "@/services/customers/customer-email";

export async function ConfirmCustomerEmailPage({ type }: { type: ContextType }) {
    const context = await getCustomerContext(type);
    if (!context) redirect("/");

    const login = type === "DEMO" ? "/demo/login" : "/login";
    const purpose = "EMAIL_VERIFICATION";
    const id = await readEmailChallengeCookie(type, purpose);
    const challenge = await getCustomerEmailChallenge(type, purpose, id);
    if (!challenge) redirect(login);

    return (
        <EmailConfirmation
            type={type}
            contextId={context.contextId}
            details={customerEmailConfirmationState(type, challenge)}
            purpose={purpose}
        >
            <Button asChild variant="ghost" className="w-full">
                <Link href={login}>Voltar para entrar</Link>
            </Button>
        </EmailConfirmation>
    );
}

export async function RecoverCustomerPasswordPage({ type }: { type: ContextType }) {
    const context = await getCustomerContext(type);
    if (!context) redirect("/");

    const purpose = "PASSWORD_RESET";
    const id = await readEmailChallengeCookie(type, purpose);
    const challenge = await getCustomerEmailChallenge(type, purpose, id);
    const initialStep = challenge?.verifiedAt ? "password" : id ? "code" : "email";

    return (
        <PasswordRecoveryForm
            type={type}
            contextId={context.contextId}
            initialStep={initialStep}
            initialDetails={customerEmailState(type, type === "DEMO" ? challenge : null)}
            key={context.contextId}
        />
    );
}
