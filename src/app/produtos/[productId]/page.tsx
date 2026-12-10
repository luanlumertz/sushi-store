import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ProductDetailsPage } from "@/components/products/product-details-page";
import { getStoreProductDetails } from "@/services/catalog/product";

type Props = { params: Promise<{ productId: string }> };

export default async function Page({ params }: Props) {
    await connection();
    const { productId } = await params;
    const product = await getStoreProductDetails(productId);
    if (!product) notFound();
    return <ProductDetailsPage mode="STORE" product={product} />;
}
