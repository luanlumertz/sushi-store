import Link from "next/link";
import {
    setDemoProductAvailabilityAction,
    setDemoProductStatusAction,
} from "@/app/actions/demo/product";
import {
    setStoreProductAvailabilityAction,
    setStoreProductStatusAction,
} from "@/app/actions/store/product";
import { ProductAvailabilityButton } from "@/components/admin/products/product-availability-button";
import { ProductFilters } from "@/components/admin/products/product-filters";
import { ProductStatusSelect } from "@/components/admin/products/product-status-select";
import { formatCurrency } from "@/utils/format-currency";
import type { AdminProductFilters } from "@/schemas/product";
import type { AdminProduct } from "@/services/catalog/product";
import type { Category } from "@/types/category";

const productStatusLabels = { DRAFT: "Rascunho", PUBLISHED: "Publicado", ARCHIVED: "Arquivado" };
const productPaths = { STORE: "/admin/produtos", DEMO: "/demo/admin/produtos" } as const;
type Mode = keyof typeof productPaths;

export function InvalidProductFilters({ mode }: { mode: Mode }) {
    return (
        <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8">
            <h1 className="text-2xl font-semibold">
                Produtos da {mode === "STORE" ? "Loja" : "Demo"}
            </h1>
            <p>Não foi possível aplicar os filtros informados.</p>
            <Link href={productPaths[mode]} className="inline-block text-sm underline">
                Limpar filtros
            </Link>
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
    const isStore = mode === "STORE";
    const setAvailabilityAction = isStore
        ? setStoreProductAvailabilityAction
        : setDemoProductAvailabilityAction;
    const setStatusAction = isStore ? setStoreProductStatusAction : setDemoProductStatusAction;
    const hasFilters = !!(
        filters.search ||
        filters.categoryId ||
        filters.status ||
        filters.isAvailable !== undefined
    );

    return (
        <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8">
            <header className="space-y-2">
                <h1 className="text-2xl font-semibold">Produtos da {isStore ? "Loja" : "Demo"}</h1>
                <p className="text-sm text-muted-foreground">
                    {isStore
                        ? "As alterações afetam o cardápio público da Loja."
                        : "As alterações afetam somente esta demonstração."}
                </p>
                <div className="flex flex-wrap gap-4">
                    <Link href={isStore ? "/admin" : "/demo"} className="text-sm underline">
                        {isStore ? "Voltar para a administração" : "Voltar para a Demo"}
                    </Link>
                    <Link href={`${basePath}/novo`} className="text-sm underline">
                        Novo produto
                    </Link>
                </div>
            </header>

            <ProductFilters
                key={JSON.stringify(filters)}
                categories={categories}
                filters={filters}
                basePath={basePath}
            />

            {products.length === 0 ? (
                <div className="space-y-3 rounded-lg border p-4 text-sm">
                    <p className="text-muted-foreground">
                        {hasFilters
                            ? "Nenhum produto corresponde aos filtros informados."
                            : "Nenhum produto cadastrado. Adicione o primeiro produto para começar."}
                    </p>
                    <Link href={hasFilters ? basePath : `${basePath}/novo`} className="underline">
                        {hasFilters ? "Limpar filtros" : "Cadastrar produto"}
                    </Link>
                </div>
            ) : (
                <ul className="divide-y rounded-lg border">
                    {products.map((product) => (
                        <li
                            key={product.id}
                            className="flex items-center justify-between gap-4 p-4"
                        >
                            <div className="min-w-0">
                                <h2 className="wrap-break-word font-medium">{product.name}</h2>
                                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
                                    <span>{product.category.name}</span>
                                    <span aria-hidden="true">•</span>
                                    <span>{productStatusLabels[product.status]}</span>
                                    <span aria-hidden="true">•</span>
                                    <span>
                                        {product.isAvailable ? "Disponível" : "Indisponível"}
                                    </span>
                                </div>
                            </div>
                            <div className="flex shrink-0 flex-col items-end gap-2">
                                <p className="whitespace-nowrap font-medium tabular-nums">
                                    {formatCurrency(product.priceInCents)}
                                </p>
                                <ProductAvailabilityButton
                                    productId={product.id}
                                    productName={product.name}
                                    isAvailable={product.isAvailable}
                                    setAvailabilityAction={setAvailabilityAction}
                                />
                                <ProductStatusSelect
                                    productId={product.id}
                                    productName={product.name}
                                    status={product.status}
                                    setStatusAction={setStatusAction}
                                />
                                <Link
                                    href={`${basePath}/${product.id}/editar`}
                                    aria-label={`Editar ${product.name}`}
                                    className="text-sm underline"
                                >
                                    Editar
                                </Link>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </main>
    );
}
