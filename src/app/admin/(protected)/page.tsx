import { requireStoreAdmin } from "@/lib/store-admin-session";
import Link from "next/link";

export default async function StoreAdminPage() {
    const admin = await requireStoreAdmin();

    return (
        <main className="space-y-4">
            <h1 className="text-2xl font-bold">Área administrativa</h1>
            <p>
                Você está conectado como {admin.name} ({admin.email}).
            </p>
            <p className="text-muted-foreground">
                Este é o acesso administrativo da Loja. As compras reais permanecem desabilitadas.
            </p>
            <div className="flex flex-wrap gap-4">
                <Link href="/admin/pedidos" className="underline">
                    Consultar pedidos da Loja
                </Link>
                <Link href="/admin/produtos" className="underline">
                    Gerenciar produtos da Loja
                </Link>
                <Link href="/admin/configuracoes" className="underline">
                    Configurações da Loja
                </Link>
            </div>
        </main>
    );
}
