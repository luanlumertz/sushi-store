import { ContextStoresProvider } from "@/components/context-stores-provider";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { TabsSkeleton } from "@/components/products/skeleton";
import { ProductsTab } from "@/components/products/tab";
import { Suspense } from "react";
import { startDemoSession } from "@/app/actions/demo-session";
import { Button } from "@/components/ui/button";
import { RestaurantInformation } from "@/components/restaurant-information";
import { getStoreSettings } from "@/services/store-settings";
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
                <Header checkoutEnabled={false} />
                <Suspense
                    fallback={
                        <p className="px-4 py-3 text-sm text-muted-foreground" role="status">
                            Carregando informações do restaurante...
                        </p>
                    }
                >
                    <StoreInformation />
                </Suspense>
                <p className="px-4 pb-3 text-sm text-muted-foreground">
                    Compras reais estão desabilitadas. Use a demonstração para experimentar um
                    pedido.
                </p>
                <form className="ml-4 mb-4" action={startDemoSession}>
                    <Button type={"submit"}>Entrar na demonstração</Button>
                </form>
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
