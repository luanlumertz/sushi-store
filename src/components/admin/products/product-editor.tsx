import type { ComponentProps } from "react";
import { AdminPageHeading } from "@/components/admin/admin-page-heading";
import { ProductForm } from "@/components/admin/products/product-form";
import { BackLink } from "@/components/layout/back-navigation";

export function ProductEditor(props: ComponentProps<typeof ProductForm>) {
    const { product, mode, categories, returnPath } = props;
    const isStore = mode === "STORE";

    return (
        <main className="space-y-6 px-5 py-6 sm:p-8">
            <AdminPageHeading
                title={product ? `Editar ${product.name}` : "Adicionar produto"}
                description={isStore ? "Cardápio da Loja" : "Cardápio fictício desta sessão"}
            >
                <BackLink href={returnPath}>Voltar aos produtos</BackLink>
            </AdminPageHeading>
            {categories.length === 0 ? (
                <p className="section-card text-sm text-muted-foreground">
                    O cadastro está indisponível porque não há categorias cadastradas.
                </p>
            ) : (
                <ProductForm key={product?.id} {...props} />
            )}
        </main>
    );
}
