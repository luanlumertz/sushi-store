import { ContextStoresProvider } from "@/components/providers/context-stores-provider";
import { Footer } from "@/components/layout/footer";
import { TabsSkeleton } from "@/components/products/skeleton";
import { ProductsTab } from "@/components/products/tab";
import { Suspense } from "react";
import { RestaurantInformation } from "@/components/restaurant-information";
import { getStoreSettings } from "@/services/store/store-settings";
import { connection } from "next/server";
import { STORE_CONTEXT_ID } from "@/data/store-context";

async function StoreInformation() {
    await connection();
    const settings = await getStoreSettings();
    return <RestaurantInformation settings={settings} />;
}

const Page = () => {
    return (
        <>
            <ContextStoresProvider contextKey="STORE">
                <main
                    id="cardapio"
                    className="site-container space-y-8 py-5 md:space-y-10 md:py-12"
                >
                    <div className="space-y-2">
                        <p className="page-kicker">SUSHI STORE · CARDÁPIO</p>
                        <h1 className="page-title">Seu sushi, do seu jeito.</h1>
                        <p className="text-muted-foreground">
                            Explore os sabores e monte sua seleção de favoritos.
                        </p>
                    </div>
                    <Suspense
                        fallback={
                            <p className="section-card text-muted-foreground" role="status">
                                Carregando informações do restaurante...
                            </p>
                        }
                    >
                        <StoreInformation />
                    </Suspense>
                    <section aria-labelledby="catalog-title" className="space-y-6">
                        <h2 id="catalog-title" className="text-xl font-semibold">
                            Cardápio
                        </h2>
                        <Suspense fallback={<TabsSkeleton />}>
                            <ProductsTab mode="STORE" contextId={STORE_CONTEXT_ID} />
                        </Suspense>
                    </section>
                </main>
                <Footer />
            </ContextStoresProvider>
        </>
    );
};

export default Page;
