import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DemoLoginForm } from "@/components/demo/account/login-form";
import { DemoAccountEntry } from "@/components/demo/account/account-entry";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { Button } from "@/components/ui/button";

export default async function Page() {
    const demoSession = await getCurrentDemoSession();

    if (!demoSession) {
        redirect("/");
    }

    const customerSession = await auth();

    if (
        customerSession?.user.contextId === demoSession.contextId &&
        customerSession.user.role === "CUSTOMER"
    ) {
        redirect("/demo");
    }

    return (
        <DemoAccountEntry
            title="Entrar na conta Demo"
            description="Entre para ver os pedidos da sua conta nesta demonstração."
            formTitle="Bem-vindo de volta"
        >
            <DemoLoginForm key={demoSession.contextId} contextId={demoSession.contextId} />
            <Button asChild variant="outline" className="w-full">
                <Link href="/demo/cadastro">Criar conta</Link>
            </Button>
        </DemoAccountEntry>
    );
}
