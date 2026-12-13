import { notFound } from "next/navigation";
import { updateStoreProductAction } from "@/app/actions/store/product";
import { ProductEditor } from "@/components/admin/products/product-editor";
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
        <ProductEditor
            mode="STORE"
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
                status: product.status,
                isAvailable: product.isAvailable,
            }}
        />
    );
}
