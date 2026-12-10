import Link from "next/link";
import { createStoreProductAction } from "@/app/actions/store-product";
import { ProductForm } from "@/components/admin/products/product-form";
import { requireStoreAdmin } from "@/lib/auth/store-admin-session";
import { getCategories } from "@/services/catalog/category";

export default async function Page() {
    await requireStoreAdmin();
    const categories = await getCategories();

    return (
        <main className="space-y-6">
            <header className="space-y-2">
                <h1 className="text-2xl font-semibold">Novo produto da Loja</h1>
                <p className="text-sm text-muted-foreground">
                    O produto será criado como rascunho. Publique-o para exibir no cardápio da Loja.
                </p>
                <Link href="/admin/produtos" className="inline-block text-sm underline">
                    Voltar para os produtos
                </Link>
            </header>
            {categories.length === 0 ? (
                <p className="rounded-lg border p-4 text-sm text-muted-foreground">
                    O cadastro está indisponível porque não há categorias cadastradas.
                </p>
            ) : (
                <ProductForm
                    categories={categories}
                    saveAction={createStoreProductAction}
                    returnPath="/admin/produtos"
                />
            )}
        </main>
    );
}
