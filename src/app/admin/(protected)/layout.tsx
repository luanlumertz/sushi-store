import type { ReactNode } from "react";
import Link from "next/link";
import { logoutStoreAdminAction } from "@/app/actions/store-admin-auth";
import { Button } from "@/components/ui/button";
import { requireStoreAdmin } from "@/lib/store-admin-session";

export default async function StoreAdminLayout({ children }: { children: ReactNode }) {
    const admin = await requireStoreAdmin();

    return (
        <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-8">
            <header className="space-y-4 border-b pb-6">
                <p className="font-semibold">Administração da Loja — {admin.name}</p>
                <nav
                    aria-label="Administração da Loja"
                    className="flex flex-wrap items-center gap-4"
                >
                    <Link href="/admin" className="underline">
                        Dashboard
                    </Link>
                    <Link href="/admin/produtos" className="underline">
                        Produtos
                    </Link>
                    <Link href="/admin/pedidos" className="underline">
                        Pedidos
                    </Link>
                    <Link href="/admin/configuracoes" className="underline">
                        Configurações
                    </Link>
                    <Link href="/admin/cancelamentos" className="underline">
                        Cancelamentos
                    </Link>
                    <Link href="/" className="underline">
                        Ver Loja
                    </Link>
                    <form action={logoutStoreAdminAction}>
                        <Button type="submit" variant="outline">
                            Sair da administração
                        </Button>
                    </form>
                </nav>
            </header>
            {children}
        </div>
    );
}
