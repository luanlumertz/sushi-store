import Link from "next/link";
import { redirect } from "next/navigation";
import { CustomerAccountEntry } from "@/components/account/account-entry";
import { CustomerLoginForm } from "@/components/account/login-form";
import { CustomerRegistrationFlow } from "@/components/account/customer-registration-flow";
import { readEmailChallengeCookie } from "@/lib/auth/email-challenge-cookie";
import {
    customerEmailConfirmationState,
    getCustomerEmailChallenge,
} from "@/services/customers/customer-email";
import { Button } from "@/components/ui/button";
import type { ContextType } from "@/generated/prisma/client";
import { getCustomerContext } from "@/lib/auth/customer-context";
import { getCurrentCustomer } from "@/lib/auth/customer-session";

export async function CustomerLoginPage({ type }: { type: ContextType }) {
    const context = await getCustomerContext(type);
    if (!context) redirect("/");

    const isDemo = type === "DEMO";
    if (await getCurrentCustomer(type)) redirect(isDemo ? "/demo" : "/conta");

    return (
        <CustomerAccountEntry
            type={type}
            title={isDemo ? "Entrar na conta Demo" : "Entrar na conta"}
            description={
                isDemo
                    ? "Entre para ver os pedidos da sua conta nesta demonstração."
                    : "Entre para acessar seus dados, endereços e pedidos da Loja."
            }
            formTitle="Bem-vindo de volta"
        >
            <CustomerLoginForm key={context.contextId} type={type} contextId={context.contextId} />
            <Button asChild variant="outline" className="w-full">
                <Link href={isDemo ? "/demo/cadastro" : "/cadastro"}>Criar conta</Link>
            </Button>
            <Button asChild variant="ghost" className="w-full">
                <Link href={isDemo ? "/demo/recuperar-senha" : "/recuperar-senha"}>
                    Esqueci minha senha
                </Link>
            </Button>
        </CustomerAccountEntry>
    );
}

export type CustomerRegistrationPageProps = {
    searchParams: Promise<{ etapa?: string | string[] }>;
};

export async function CustomerRegistrationPage({
    type,
    searchParams,
}: CustomerRegistrationPageProps & { type: ContextType }) {
    const context = await getCustomerContext(type);
    if (!context) redirect("/");

    const isDemo = type === "DEMO";
    if (!isDemo && (await getCurrentCustomer(type))) redirect("/conta");

    const purpose = "CUSTOMER_REGISTRATION";
    const { etapa } = await searchParams;
    const id = etapa === "dados" ? undefined : await readEmailChallengeCookie(type, purpose);
    const challenge = await getCustomerEmailChallenge(type, purpose, id);
    return (
        <CustomerRegistrationFlow
            key={context.contextId}
            type={type}
            contextId={context.contextId}
            initialDetails={challenge ? customerEmailConfirmationState(type, challenge) : null}
        />
    );
}
