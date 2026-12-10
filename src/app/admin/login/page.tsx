import Link from "next/link";
import { redirect } from "next/navigation";
import { StoreAdminLoginForm } from "@/components/admin/store-admin-login-form";
import { getCurrentStoreAdmin } from "@/lib/auth/store-admin-session";

export default async function StoreAdminLoginPage() {
    const admin = await getCurrentStoreAdmin();
    if (admin) redirect("/admin");

    return (
        <main className="mx-auto w-full max-w-md space-y-6 px-4 py-8">
            <Link href="/" className="underline">
                Voltar para a Loja
            </Link>
            <div className="space-y-2">
                <h1 className="text-2xl font-bold">Administração da Loja</h1>
                <p className="text-sm text-muted-foreground">
                    Acesso exclusivo ao administrador. Para experimentar os recursos, entre na Demo.
                </p>
            </div>
            <StoreAdminLoginForm />
        </main>
    );
}
