import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getDemoProducts, getStoreProducts } from "@/services/catalog/product";
import { Product } from "@/types/product";
import { ProductEmpty } from "@/components/products/empty";
import { ProductItem } from "@/components/products/item";
import { connection } from "next/server";
import { getCategories } from "@/services/catalog/category";

type Tab = {
    title: string;
    value: string;
    products: Product[];
};

type Props = {
    mode: "STORE" | "DEMO";
    contextId: string;
};

const DEFAULT_CATEGORY = "sushi";

export const ProductsTab = async ({ mode, contextId }: Props) => {
    // Busca o cardápio a cada requisição, sem fixar os dados no build.
    await connection();

    const [products, categories] = await Promise.all([
        mode === "DEMO" ? getDemoProducts(contextId) : getStoreProducts(),
        getCategories(),
    ]);

    const tabs: Tab[] = categories.map((category) => ({
        title: category.name,
        value: category.slug,
        products: products.filter((product) => product.category === category.slug),
    }));

    if (tabs.length === 0) {
        return <ProductEmpty message="O cardápio ainda não tem categorias disponíveis." />;
    }

    const defaultCategory = tabs.some((tab) => tab.value === DEFAULT_CATEGORY)
        ? DEFAULT_CATEGORY
        : tabs[0].value;

    return (
        <Tabs defaultValue={defaultCategory} className="gap-6">
            <div className="overflow-x-auto pb-1">
                <TabsList
                    aria-label="Categorias do cardápio"
                    className="flex h-10 w-full min-w-[320px]"
                >
                    {tabs.map((item) => (
                        <TabsTrigger key={item.value} value={item.value}>
                            {item.title}
                        </TabsTrigger>
                    ))}
                </TabsList>
            </div>
            {tabs.map((item) => (
                <TabsContent key={item.value} value={item.value}>
                    {item.products.length > 0 && (
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {item.products.map((product, index) => (
                                <ProductItem
                                    key={product.id}
                                    item={product}
                                    mode={mode}
                                    contextId={contextId}
                                    loading={
                                        item.value === defaultCategory && index === 0
                                            ? "eager"
                                            : "lazy"
                                    }
                                />
                            ))}
                        </div>
                    )}
                    {item.products.length <= 0 && <ProductEmpty />}
                </TabsContent>
            ))}
        </Tabs>
    );
};
