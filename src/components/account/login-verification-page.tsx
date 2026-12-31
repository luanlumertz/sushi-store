import { redirect } from "next/navigation";
import { EmailFlowLayout } from "@/components/account/email-flow-layout";
import { LoginVerificationForm } from "@/components/account/login-verification-form";
import { getCurrentCustomer } from "@/lib/auth/customer-session";
import { loginFlows } from "@/lib/auth/login-flow";
import { getCurrentStoreAdmin } from "@/lib/auth/store-admin-session";
import type { LoginFlow } from "@/schemas/auth";
import { getPendingLoginDetails } from "@/services/auth/login-verification";

export async function LoginVerificationPage({ flow }: { flow: LoginFlow }) {
    const { type, role, login, home } = loginFlows[flow];
    const current = await (role === "ADMIN" ? getCurrentStoreAdmin() : getCurrentCustomer(type));
    if (current) redirect(home);

    const details = await getPendingLoginDetails(flow);
    if (!details) redirect(login);

    return (
        <EmailFlowLayout
            title="Confirme seu login"
            description={
                <>
                    {type === "DEMO"
                        ? "Use o código de demonstração exibido nesta página para entrar com "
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
                        {type === "DEMO" ? (
                            "Selecione Reenviar código para gerar outro código de demonstração."
                        ) : (
                            <>
                                Confira a pasta de <strong>spam ou lixo eletrônico</strong>. Se
                                precisar, selecione Reenviar código.
                            </>
                        )}
                    </p>
                </>
            }
        >
            <h2 className="text-xl font-semibold">Verificação em duas etapas</h2>
            <LoginVerificationForm
                flow={flow}
                contextId={details.contextId}
                details={{ demoCode: details.demoCode, resendAt: details.resendAt }}
            />
        </EmailFlowLayout>
    );
}
