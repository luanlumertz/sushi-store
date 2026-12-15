import Link from "next/link";
import { redirect } from "next/navigation";
import { CustomerAccountEntry } from "@/components/account/account-entry";
import { CustomerLoginForm } from "@/components/account/login-form";
import { CustomerRegisterForm } from "@/components/account/register-form";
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
        </CustomerAccountEntry>
    );
}

export async function CustomerRegistrationPage({ type }: { type: ContextType }) {
    const context = await getCustomerContext(type);
    if (!context) redirect("/");

    const isDemo = type === "DEMO";
    if (!isDemo && (await getCurrentCustomer(type))) redirect("/conta");

    return (
        <CustomerAccountEntry
            type={type}
            title={isDemo ? "Criar conta na Demo" : "Criar conta na Loja"}
            description={
                isDemo
                    ? "A conta pertence a esta demonstração e será removida quando a sessão for restaurada ou excluída."
                    : "Crie sua conta para salvar seus dados e endereços na Loja."
            }
            formTitle="Criar minha conta"
        >
            <CustomerRegisterForm
                key={context.contextId}
                type={type}
                contextId={context.contextId}
            />
            <Button asChild variant="outline" className="w-full">
                <Link href={isDemo ? "/demo/login" : "/login"}>Já tenho uma conta</Link>
            </Button>
        </CustomerAccountEntry>
    );
}
