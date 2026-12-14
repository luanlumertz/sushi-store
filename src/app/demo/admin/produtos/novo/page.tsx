import { redirect } from "next/navigation";
import { createDemoProductAction } from "@/app/actions/demo/product";
import { ProductEditor } from "@/components/admin/products/product-editor";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { getCategories } from "@/services/catalog/category";

export default async function Page() {
    const session = await getCurrentDemoSession();
    if (!session) redirect("/");
    const categories = await getCategories();

    return (
        <ProductEditor
            mode="DEMO"
            categories={categories}
            saveAction={createDemoProductAction.bind(null, session.contextId)}
            returnPath="/demo/admin/produtos"
        />
    );
}
