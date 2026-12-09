import Image from "next/image";
import Link from "next/link";
import { ContextStoresProvider } from "@/components/context-stores-provider";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { DemoCartReview } from "@/components/checkout/demo-cart-review";
import { AddToCartForm } from "@/components/products/add-to-cart-form";
import { formatCurrency } from "@/lib/format-currency";
import type { ProductDetails } from "@/types/product";

type Props = { mode: "STORE" | "DEMO"; product: ProductDetails };

export function ProductDetailsPage({ mode, product }: Props) {
    const isDemo = mode === "DEMO";
    return (
        <div className="mx-auto w-full max-w-4xl">
            <ContextStoresProvider contextKey={isDemo ? `DEMO:${product.contextId}` : "STORE"}>
                <Header
                    checkoutEnabled={false}
                    cartAction={isDemo ? <DemoCartReview /> : undefined}
                />
                <main className="space-y-6 px-4 py-8">
                    <Link href={isDemo ? "/demo" : "/"} className="text-sm underline">
                        Voltar ao cardápio
                    </Link>
                    <p className="text-sm text-muted-foreground">
                        {isDemo
                            ? "Modo Demo — produto e carrinho exclusivos desta sessão."
                            : "Compras reais estão desabilitadas. Use a Demo para experimentar o checkout."}
                    </p>
                    <div className="grid gap-6 sm:grid-cols-2">
                        <Image
                            src={product.image}
                            alt={product.name}
                            width={800}
                            height={600}
                            sizes="(min-width: 896px) 420px, (min-width: 640px) 50vw, 100vw"
                            className="w-full rounded-lg object-contain"
                        />
                        <div className="space-y-4">
                            <h1 className="text-2xl font-semibold wrap-break-word">
                                {product.name}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                Categoria: {product.categoryName}
                            </p>
                            <p className="text-xl font-medium">
                                {formatCurrency(product.priceInCents)}
                            </p>
                            <p className="whitespace-pre-wrap wrap-break-word">
                                {product.description}
                            </p>
                            <p role="status" className="text-sm text-muted-foreground">
                                {product.isAvailable
                                    ? "Disponível no cardápio."
                                    : "Produto indisponível no momento."}
                            </p>
                            <AddToCartForm
                                key={product.id}
                                product={product}
                                mode={mode}
                                contextId={product.contextId}
                                isAvailable={product.isAvailable}
                            />
                        </div>
                    </div>
                </main>
                <Footer />
            </ContextStoresProvider>
        </div>
    );
}
