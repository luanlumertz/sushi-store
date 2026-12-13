import {
    InvalidProductFilters,
    ProductsManagement,
} from "@/components/admin/products/products-management";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { parseProductSearchParams } from "@/utils/search-params/parse-product-search-params";
import { getCategories } from "@/services/catalog/category";
import { getDemoAdminProducts } from "@/services/catalog/product";
import { redirect } from "next/navigation";

type Props = {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Page({ searchParams }: Props) {
    const session = await getCurrentDemoSession();
    if (!session) redirect("/");

    const result = parseProductSearchParams(await searchParams);
    if (!result.success) {
        return <InvalidProductFilters mode="DEMO" message={result.error.issues[0].message} />;
    }

    const [products, categories] = await Promise.all([
        getDemoAdminProducts(result.data),
        getCategories(),
    ]);

    return (
        <ProductsManagement
            mode="DEMO"
            products={products}
            categories={categories}
            filters={result.data}
        />
    );
}
