import Link from "next/link";
import { Plus } from "lucide-react";
import { AdminPageHeading } from "@/components/admin/admin-page-heading";
import { ProductFilters } from "@/components/admin/products/product-filters";
import { ProductVisibilityActions } from "@/components/admin/products/product-visibility-actions";
import { productStatusLabels } from "@/data/product-status-labels";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/utils/format-currency";
import type { AdminProductFilters } from "@/schemas/product";
import type { AdminProduct } from "@/services/catalog/product";
import type { Category } from "@/types/category";

const productPaths = { STORE: "/admin/produtos", DEMO: "/demo/admin/produtos" } as const;
type Mode = keyof typeof productPaths;

export function InvalidProductFilters({ mode, message }: { mode: Mode; message: string }) {
    return (
        <main className="space-y-6 px-5 py-6 sm:p-8">
            <AdminPageHeading title="Produtos" />
            <section className="section-card space-y-4">
                <p role="alert" className="text-sm text-destructive">
                    Não foi possível aplicar os filtros informados. {message}
                </p>
                <Button asChild variant="outline">
                    <Link href={productPaths[mode]}>Limpar filtros</Link>
                </Button>
            </section>
        </main>
    );
}

type Props = {
    mode: Mode;
    products: AdminProduct[];
    categories: Category[];
    filters: AdminProductFilters;
};

export function ProductsManagement({ mode, products, categories, filters }: Props) {
    const basePath = productPaths[mode];
    const hasFilters = Boolean(
        filters.search ||
        filters.categoryId ||
        filters.status ||
        filters.isAvailable !== undefined ||
        filters.minPriceInCents !== undefined ||
        filters.maxPriceInCents !== undefined,
    );

    return (
        <main className="space-y-6 px-5 py-6 sm:p-8">
            <AdminPageHeading
                title="Produtos"
                description={
                    mode === "STORE"
                        ? "Gerencie os produtos do cardápio da Loja."
                        : "Gerencie o cardápio fictício desta sessão."
                }
            />
            <Button asChild>
                <Link href={`${basePath}/novo`}>
                    <Plus aria-hidden="true" />
                    Novo produto
                </Link>
            </Button>
            <ProductFilters
                key={JSON.stringify(filters)}
                categories={categories}
                filters={filters}
                basePath={basePath}
            />

            <section className="section-card space-y-4">
                <h2 className="text-lg font-semibold">
                    Cardápio · {products.length === 1 ? "1 produto" : `${products.length} produtos`}
                </h2>
                {products.length === 0 ? (
                    <div className="space-y-3 rounded-lg bg-muted/55 p-4 text-sm">
                        <p className="text-muted-foreground">
                            {hasFilters
                                ? "Nenhum produto corresponde aos filtros informados."
                                : "Nenhum produto cadastrado."}
                        </p>
                        <Button asChild variant="outline">
                            <Link href={hasFilters ? basePath : `${basePath}/novo`}>
                                {hasFilters ? "Limpar filtros" : "Cadastrar produto"}
                            </Link>
                        </Button>
                    </div>
                ) : (
                    <>
                        <div
                            aria-hidden="true"
                            className="mb-3 hidden grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)_156px] gap-4 rounded-md bg-muted px-4 py-2 text-xs font-medium text-muted-foreground md:grid"
                        >
                            <span>Produto</span>
                            <span>Situação</span>
                            <span>Preço</span>
                            <span>Ações</span>
                        </div>
                        <ul className="space-y-3">
                            {products.map((product) => (
                                <li
                                    key={product.id}
                                    className="grid items-start gap-3 rounded-lg bg-muted/55 p-4 text-sm md:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)_156px] md:gap-4"
                                >
                                    <div className="min-w-0 space-y-1">
                                        <h3 className="wrap-break-word font-semibold">
                                            {product.name}
                                        </h3>
                                        <p className="text-xs text-muted-foreground">
                                            {product.category.name}
                                        </p>
                                    </div>
                                    <div className="space-y-1 text-muted-foreground">
                                        <p>
                                            <span className="md:sr-only">Publicação: </span>
                                            {productStatusLabels[product.status]}
                                        </p>
                                        <p className="text-xs">
                                            {product.isAvailable ? "Disponível" : "Indisponível"}
                                        </p>
                                    </div>
                                    <p className="font-medium tabular-nums">
                                        <span className="md:sr-only">Preço: </span>
                                        {formatCurrency(product.priceInCents)}
                                    </p>
                                    <div className="flex items-center gap-2">
                                        <Button
                                            asChild
                                            variant="outline"
                                            className="min-w-0 flex-1"
                                        >
                                            <Link
                                                href={`${basePath}/${product.id}/editar`}
                                                aria-label={`Editar ${product.name}`}
                                            >
                                                Editar
                                            </Link>
                                        </Button>
                                        <ProductVisibilityActions
                                            mode={mode}
                                            product={{
                                                id: product.id,
                                                name: product.name,
                                                status: product.status,
                                                isAvailable: product.isAvailable,
                                            }}
                                            compact
                                        />
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </section>
        </main>
    );
}
