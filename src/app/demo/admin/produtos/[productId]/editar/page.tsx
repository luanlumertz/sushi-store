import { notFound, redirect } from "next/navigation";
import { updateDemoProductAction } from "@/app/actions/demo/product";
import { ProductEditor } from "@/components/admin/products/product-editor";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { getCategories } from "@/services/catalog/category";
import { getDemoAdminProductById } from "@/services/catalog/product";

type Props = { params: Promise<{ productId: string }> };

export default async function Page({ params }: Props) {
    const session = await getCurrentDemoSession();
    if (!session) redirect("/");
    const { productId } = await params;
    const product = await getDemoAdminProductById(productId);
    if (!product) notFound();
    const categories = await getCategories();

    return (
        <ProductEditor
            mode="DEMO"
            categories={categories}
            returnPath="/demo/admin/produtos"
            saveAction={updateDemoProductAction.bind(null, session.contextId, product.id)}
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
