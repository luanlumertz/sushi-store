"use client";

import Link from "next/link";
import { useState } from "react";
import { CustomerAccountEntry } from "@/components/account/account-entry";
import { CustomerRegisterForm } from "@/components/account/register-form";
import { EmailConfirmation } from "@/components/account/email-confirmation";
import type { CustomerEmailConfirmationDetails } from "@/services/customers/customer-email";
import { Button } from "@/components/ui/button";
import type { ContextType } from "@/generated/prisma/client";

export function CustomerRegistrationFlow({
    type,
    contextId,
    initialDetails,
}: {
    type: ContextType;
    contextId: string;
    initialDetails: CustomerEmailConfirmationDetails | null;
}) {
    const [details, setDetails] = useState(initialDetails);
    const isDemo = type === "DEMO";

    function showStep(nextDetails: CustomerEmailConfirmationDetails | null) {
        const url = new URL(window.location.href);
        if (nextDetails) url.searchParams.delete("etapa");
        else url.searchParams.set("etapa", "dados");
        window.history.replaceState(null, "", url);
        setDetails(nextDetails);
    }

    return (
        <>
            <div hidden={Boolean(details)} className={details ? "hidden" : "contents"}>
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
                        type={type}
                        contextId={contextId}
                        onRegistered={showStep}
                    />
                    <Button asChild variant="outline" className="w-full">
                        <Link href={isDemo ? "/demo/login" : "/login"}>Já tenho uma conta</Link>
                    </Button>
                </CustomerAccountEntry>
            </div>
            {details && (
                <EmailConfirmation
                    type={type}
                    contextId={contextId}
                    details={details}
                    purpose="CUSTOMER_REGISTRATION"
                >
                    <Button
                        type="button"
                        variant="ghost"
                        className="w-full"
                        onClick={() => showStep(null)}
                    >
                        Voltar para o cadastro
                    </Button>
                </EmailConfirmation>
            )}
        </>
    );
}
