import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { DemoProfileForm } from "@/components/demo/account/profile-form";

export default async function Page() {
    const demoSession = await getCurrentDemoSession();

    if (!demoSession) {
        redirect("/");
    }

    const customerSession = await auth();

    if (
        !customerSession ||
        customerSession.user.contextId !== demoSession.contextId ||
        customerSession.user.role !== "CUSTOMER"
    ) {
        redirect("/demo/login");
    }

    const customer = customerSession.user;

    return (
        <main className="w-full max-w-md mx-auto px-4 py-8 space-y-6">
            <header className="space-y-2">
                <h1 className="text-2xl font-semibold">Minha conta</h1>

                <p className="text-sm text-muted-foreground">
                    Dados da sua conta nesta demonstração.
                </p>

                <Link href="/demo" className="inline-block text-sm underline">
                    Voltar para a Demo
                </Link>
            </header>

            <dl className="rounded-lg border p-4">
                <div>
                    <dt className="text-sm text-muted-foreground">E-mail</dt>
                    <dd className="wrap-break-word">{customer.email}</dd>
                </div>
            </dl>

            <DemoProfileForm
                key={customer.id}
                contextId={demoSession.contextId}
                userId={customer.id}
                name={customer.name ?? ""}
            />
        </main>
    );
}
