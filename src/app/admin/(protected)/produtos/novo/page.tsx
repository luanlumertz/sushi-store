import { createStoreProductAction } from "@/app/actions/store/product";
import { ProductEditor } from "@/components/admin/products/product-editor";
import { requireStoreAdmin } from "@/lib/auth/store-admin-session";
import { getCategories } from "@/services/catalog/category";

export default async function Page() {
    await requireStoreAdmin();
    const categories = await getCategories();

    return (
        <ProductEditor
            mode="STORE"
            categories={categories}
            saveAction={createStoreProductAction}
            returnPath="/admin/produtos"
        />
    );
}
