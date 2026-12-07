import { requireStoreAdmin } from "@/lib/store-admin-session";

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
        </main>
    );
}
