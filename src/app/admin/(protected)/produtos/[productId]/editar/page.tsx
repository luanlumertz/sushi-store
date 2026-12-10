import Link from "next/link";
import { notFound } from "next/navigation";
import { updateStoreProductAction } from "@/app/actions/store-product";
import { ProductForm } from "@/components/admin/products/product-form";
import { requireStoreAdmin } from "@/lib/auth/store-admin-session";
import { getCategories } from "@/services/catalog/category";
import { getStoreAdminProductById } from "@/services/catalog/product";

type Props = { params: Promise<{ productId: string }> };

export default async function Page({ params }: Props) {
    await requireStoreAdmin();
    const { productId } = await params;
    const product = await getStoreAdminProductById(productId);
    if (!product) notFound();
    const categories = await getCategories();

    return (
        <main className="space-y-6">
            <header className="space-y-2">
                <h1 className="text-2xl font-semibold">Editar produto da Loja</h1>
                <p className="text-sm text-muted-foreground">
                    As alterações afetam o cardápio público da Loja.
                </p>
                <Link href="/admin/produtos" className="inline-block text-sm underline">
                    Voltar para os produtos
                </Link>
            </header>
            <ProductForm
                key={product.id}
                categories={categories}
                returnPath="/admin/produtos"
                saveAction={updateStoreProductAction.bind(null, product.id)}
                product={{
                    id: product.id,
                    name: product.name,
                    description: product.description,
                    categoryId: product.category.id,
                    image: product.image,
                    priceInCents: product.priceInCents,
                }}
            />
        </main>
    );
}
