import {
    InvalidProductFilters,
    ProductsManagement,
} from "@/components/admin/products/products-management";
import { requireStoreAdmin } from "@/lib/auth/store-admin-session";
import { parseProductSearchParams } from "@/utils/search-params/parse-product-search-params";
import { getCategories } from "@/services/catalog/category";
import { getStoreAdminProducts } from "@/services/catalog/product";

type Props = {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Page({ searchParams }: Props) {
    await requireStoreAdmin();
    const result = parseProductSearchParams(await searchParams);
    if (!result.success) {
        return <InvalidProductFilters mode="STORE" message={result.error.issues[0].message} />;
    }

    const [products, categories] = await Promise.all([
        getStoreAdminProducts(result.data),
        getCategories(),
    ]);
    return (
        <ProductsManagement
            mode="STORE"
            products={products}
            categories={categories}
            filters={result.data}
        />
    );
}
