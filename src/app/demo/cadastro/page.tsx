import Link from "next/link";
import { redirect } from "next/navigation";
import { DemoRegisterForm } from "@/components/demo/account/register-form";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";

export default async function Page() {
    const session = await getCurrentDemoSession();

    if (!session) {
        redirect("/");
    }

    return (
        <main className="w-full max-w-md mx-auto px-4 py-8 space-y-6">
            <header className="space-y-2">
                <h1 className="text-2xl font-semibold">Criar conta na Demo</h1>

                <p className="text-sm text-muted-foreground">
                    Esta conta pertence somente à demonstração atual e será removida quando ela for
                    restaurada ou seus dados forem excluídos.
                </p>

                <Link href="/demo" className="inline-block text-sm underline">
                    Voltar para a Demo
                </Link>
            </header>

            <DemoRegisterForm key={session.contextId} contextId={session.contextId} />
        </main>
    );
}
