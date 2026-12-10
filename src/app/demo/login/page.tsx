import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DemoLoginForm } from "@/components/demo/account/login-form";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";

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
        <main className="w-full max-w-md mx-auto px-4 py-8 space-y-6">
            <header className="space-y-2">
                <h1 className="text-2xl font-semibold">Entrar na conta Demo</h1>

                <p className="text-sm text-muted-foreground">
                    Use uma conta criada nesta demonstração.
                </p>

                <nav className="flex flex-wrap gap-4 text-sm">
                    <Link href="/demo" className="underline">
                        Voltar para a Demo
                    </Link>

                    <Link href="/demo/cadastro" className="underline">
                        Criar conta
                    </Link>
                </nav>
            </header>

            <DemoLoginForm key={demoSession.contextId} contextId={demoSession.contextId} />
        </main>
    );
}
