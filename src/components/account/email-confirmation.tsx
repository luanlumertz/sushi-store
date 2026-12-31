"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { resendCustomerCodeAction, submitCustomerCodeAction } from "@/app/actions/customer-email";
import type { ContextType } from "@/generated/prisma/client";
import { EmailFlowLayout } from "@/components/account/email-flow-layout";
import { EmailCodeForm } from "@/components/account/email-code-form";
import { toast } from "sonner";
import type { CustomerEmailConfirmationDetails } from "@/services/customers/customer-email";
import { clearCustomerAuthDraft } from "@/utils/customer-auth-draft";

export function EmailConfirmation({
    type,
    contextId,
    details,
    purpose,
    children,
}: {
    type: ContextType;
    contextId: string;
    details: CustomerEmailConfirmationDetails;
    purpose: "CUSTOMER_REGISTRATION" | "EMAIL_VERIFICATION";
    children?: ReactNode;
}) {
    const router = useRouter();
    const isDemo = type === "DEMO";

    return (
        <EmailFlowLayout
            title="Confirme seu e-mail"
            description={
                <>
                    {isDemo
                        ? "Use o código de seis dígitos exibido nesta página para confirmar "
                        : "Enviamos um código de seis dígitos para "}
                    <strong className="font-semibold wrap-anywhere text-foreground">
                        {details.email}
                    </strong>
                    .
                </>
            }
            aside={
                <>
                    <h2 className="text-xl font-semibold">Não encontrou o código?</h2>
                    <p className="text-sm text-muted-foreground">
                        {isDemo ? (
                            "Use Reenviar código para gerar outro código de demonstração."
                        ) : (
                            <>
                                Confira também a pasta de <strong>spam ou lixo eletrônico</strong>.
                                Se precisar, selecione Reenviar código.
                            </>
                        )}
                    </p>
                </>
            }
        >
            <h2 className="text-xl font-semibold">Código de confirmação</h2>
            <EmailCodeForm
                confirmLabel={
                    purpose === "CUSTOMER_REGISTRATION"
                        ? "Confirmar e criar conta"
                        : "Confirmar e-mail"
                }
                submitCode={(code) => submitCustomerCodeAction(type, contextId, purpose, code)}
                resendCode={() => resendCustomerCodeAction(type, contextId, purpose)}
                details={details}
                codeHint="O código vale por até 10 minutos. Se pedir outro, use o mais recente."
                onConfirmed={() => {
                    if (purpose === "CUSTOMER_REGISTRATION")
                        clearCustomerAuthDraft("cadastro", contextId);
                    toast.success("E-mail confirmado. Entre para acessar sua conta.");
                    router.replace(type === "DEMO" ? "/demo/login" : "/login");
                }}
            >
                {children}
            </EmailCodeForm>
        </EmailFlowLayout>
    );
}
