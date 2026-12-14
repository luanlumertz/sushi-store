"use client";

import { Product } from "@/types/product";
import Link from "next/link";
import { AddToCartForm } from "@/components/products/add-to-cart-form";
import { ProductImage } from "@/components/products/product-image";
import { formatCurrency } from "@/utils/format-currency";

type Props = {
    item: Product;
    loading?: "eager" | "lazy";
    mode: "STORE" | "DEMO";
    contextId: string;
};

export const ProductItem = ({ item, loading = "lazy", mode, contextId }: Props) => {
    const detailsPath = `${mode === "DEMO" ? "/demo/produtos" : "/produtos"}/${item.id}`;

    return (
        <article className="flex h-full flex-col overflow-hidden rounded-xl border bg-card text-card-foreground">
            <Link
                href={detailsPath}
                aria-label={`Ver detalhes de ${item.name}`}
                className="block overflow-hidden focus-visible:-outline-offset-4"
            >
                <ProductImage
                    src={item.image}
                    alt={item.name}
                    width={400}
                    height={300}
                    loading={loading}
                    sizes="(min-width: 1200px) 352px, (min-width: 1024px) calc((100vw - 144px) / 3), (min-width: 768px) calc((100vw - 120px) / 2), (min-width: 640px) calc((100vw - 64px) / 2), calc(100vw - 40px)"
                    className="aspect-[4/3] w-full bg-muted object-cover transition-transform duration-200 motion-safe:hover:scale-[1.03]"
                />
            </Link>
            <div className="flex flex-1 flex-col gap-4 p-5">
                <h3 className="min-h-[58px] text-xl leading-[1.45] font-semibold wrap-break-word">
                    <Link href={detailsPath} className="hover:underline underline-offset-4">
                        {item.name}
                    </Link>
                </h3>
                <p className="mt-auto text-xl font-semibold">{formatCurrency(item.priceInCents)}</p>
                <AddToCartForm
                    product={item}
                    mode={mode}
                    contextId={contextId}
                    showQuantity={false}
                />
            </div>
        </article>
    );
};
