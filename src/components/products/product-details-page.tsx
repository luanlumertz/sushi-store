import { ProductImage } from "@/components/products/product-image";
import { BackLink } from "@/components/layout/back-navigation";
import { ContextStoresProvider } from "@/components/providers/context-stores-provider";
import { Footer } from "@/components/layout/footer";
import { AddToCartForm } from "@/components/products/add-to-cart-form";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatCurrency } from "@/utils/format-currency";
import type { ProductDetails } from "@/types/product";

type Props = { mode: "STORE" | "DEMO"; product: ProductDetails };

export function ProductDetailsPage({ mode, product }: Props) {
    const isDemo = mode === "DEMO";
    return (
        <>
            <ContextStoresProvider contextKey={isDemo ? `DEMO:${product.contextId}` : "STORE"}>
                <main className="site-container space-y-6 py-5 md:py-12">
                    <div>
                        <BackLink href={isDemo ? "/demo" : "/"}>Voltar ao cardápio</BackLink>
                    </div>
                    <div className="grid gap-6 sm:grid-cols-2">
                        <div className="self-start overflow-hidden rounded-xl border bg-card">
                            <ProductImage
                                src={product.image}
                                alt={product.name}
                                width={800}
                                height={600}
                                sizes="(min-width: 1200px) 540px, (min-width: 768px) calc((100vw - 120px) / 2), (min-width: 640px) calc((100vw - 64px) / 2), calc(100vw - 40px)"
                                className="aspect-4/3 w-full object-cover"
                            />
                        </div>
                        <div className="section-card min-w-0 space-y-4">
                            <p className="page-kicker">{product.categoryName}</p>
                            <h1 className="page-title wrap-break-word">{product.name}</h1>
                            <p className="text-xl font-semibold tabular-nums">
                                {formatCurrency(product.priceInCents)}
                            </p>
                            <p className="whitespace-pre-wrap wrap-break-word text-muted-foreground">
                                {product.description}
                            </p>
                            <StatusBadge variant={product.isAvailable ? "success" : "warning"}>
                                {product.isAvailable
                                    ? "Disponível no cardápio."
                                    : "Produto indisponível no momento."}
                            </StatusBadge>
                            <div className="border-t pt-4">
                                <AddToCartForm
                                    key={product.id}
                                    product={product}
                                    mode={mode}
                                    contextId={product.contextId}
                                    isAvailable={product.isAvailable}
                                />
                            </div>
                        </div>
                    </div>
                </main>
                <Footer />
            </ContextStoresProvider>
        </>
    );
}
