import { ContextStoresProvider } from "@/components/providers/context-stores-provider";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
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
        <div className="w-full max-w-4xl mx-auto">
            <ContextStoresProvider contextKey="STORE">
                <Header />
                <Suspense
                    fallback={
                        <p className="px-4 py-3 text-sm text-muted-foreground" role="status">
                            Carregando informações do restaurante...
                        </p>
                    }
                >
                    <StoreInformation />
                </Suspense>
                <div className="mx-4">
                    <Suspense fallback={<TabsSkeleton />}>
                        <ProductsTab mode="STORE" contextId={STORE_CONTEXT_ID} />
                    </Suspense>
                </div>
                <Footer />
            </ContextStoresProvider>
        </div>
    );
};

export default Page;
