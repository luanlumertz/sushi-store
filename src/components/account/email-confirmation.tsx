"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { ContextType } from "@/generated/prisma/client";
import { EmailFlowLayout } from "@/components/account/email-flow-layout";
import { EmailCodeForm, type EmailCodeDetails } from "@/components/account/email-code-form";
import { toast } from "sonner";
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
    details: EmailCodeDetails;
    purpose: "CUSTOMER_REGISTRATION" | "EMAIL_VERIFICATION";
    children?: ReactNode;
}) {
    const router = useRouter();

    return (
        <EmailFlowLayout
            title="Confirme seu e-mail"
            description="Digite o código de seis dígitos para concluir a confirmação."
            aside={
                <>
                    <h2 className="text-xl font-semibold">Precisa de ajuda?</h2>
                    <p className="text-sm text-muted-foreground">
                        {type === "DEMO"
                            ? "Use o código exibido nesta página."
                            : "Confira a caixa de entrada e a pasta de spam. Se precisar, solicite outro código."}
                    </p>
                </>
            }
        >
            <h2 className="text-xl font-semibold">Código de confirmação</h2>
            <EmailCodeForm
                type={type}
                contextId={contextId}
                purpose={purpose}
                details={details}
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
