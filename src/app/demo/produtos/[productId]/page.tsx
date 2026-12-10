import { notFound, redirect } from "next/navigation";
import { ProductDetailsPage } from "@/components/products/product-details-page";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { getDemoProductDetails } from "@/services/catalog/product";

type Props = { params: Promise<{ productId: string }> };

export default async function Page({ params }: Props) {
    const session = await getCurrentDemoSession();
    if (!session) redirect("/");
    const { productId } = await params;
    const product = await getDemoProductDetails(productId, session.contextId);
    if (!product) notFound();
    return <ProductDetailsPage mode="DEMO" product={product} />;
}
