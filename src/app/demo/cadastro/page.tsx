import Link from "next/link";
import { redirect } from "next/navigation";
import { DemoRegisterForm } from "@/components/demo/account/register-form";
import { DemoAccountEntry } from "@/components/demo/account/account-entry";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { Button } from "@/components/ui/button";

export default async function Page() {
    const session = await getCurrentDemoSession();

    if (!session) {
        redirect("/");
    }

    return (
        <DemoAccountEntry
            title="Criar conta na Demo"
            description="A conta pertence a esta demonstração e será removida quando a sessão for restaurada ou excluída."
            formTitle="Criar minha conta"
        >
            <DemoRegisterForm key={session.contextId} contextId={session.contextId} />
            <Button asChild variant="outline" className="w-full">
                <Link href="/demo/login">Já tenho uma conta</Link>
            </Button>
        </DemoAccountEntry>
    );
}
