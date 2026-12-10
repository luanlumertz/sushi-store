import type { ReactNode } from "react";
import { logoutStoreAdminAction } from "@/app/actions/store/admin-auth";
import { Button } from "@/components/ui/button";
import { requireStoreAdmin } from "@/lib/auth/store-admin-session";

export default async function StoreAdminLayout({ children }: { children: ReactNode }) {
    const admin = await requireStoreAdmin();

    return (
        <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-8">
            <header className="space-y-4 border-b pb-6">
                <p className="font-semibold">Administração da Loja — {admin.name}</p>
                <form action={logoutStoreAdminAction}>
                    <Button type="submit" variant="outline">
                        Sair da administração
                    </Button>
                </form>
            </header>
            {children}
        </div>
    );
}
