import Form from "next/form";
import Link from "next/link";
import { AdminAdditionalFilters } from "@/components/admin/admin-additional-filters";
import { AdminFilterSelect } from "@/components/admin/admin-filter-select";
import { productStatusLabels } from "@/data/product-status-labels";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { AdminProductFilters } from "@/schemas/product";
import type { Category } from "@/types/category";

type Props = {
    categories: Category[];
    filters: AdminProductFilters;
    basePath: string;
};

export function ProductFilters({ categories, filters, basePath }: Props) {
    return (
        <Form action={basePath} scroll={false} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Field>
                <FieldLabel htmlFor="filter-search">Buscar produto</FieldLabel>
                <Input
                    id="filter-search"
                    name="search"
                    type="search"
                    maxLength={100}
                    defaultValue={filters.search ?? ""}
                    placeholder="Nome do produto"
                />
            </Field>
            <AdminFilterSelect
                id="filter-category"
                name="categoryId"
                label="Categoria"
                value={filters.categoryId}
                allLabel="Todas as categorias"
                options={categories.map(({ id, name }) => [id, name])}
            />
            <AdminFilterSelect
                id="filter-status"
                name="status"
                label="Publicação"
                value={filters.status}
                allLabel="Todos os status"
                options={Object.entries(productStatusLabels)}
            />
            <AdminFilterSelect
                id="filter-availability"
                name="isAvailable"
                label="Disponibilidade"
                value={filters.isAvailable?.toString()}
                allLabel="Todas"
                options={[
                    ["true", "Disponíveis"],
                    ["false", "Indisponíveis"],
                ]}
            />

            <AdminAdditionalFilters
                minPriceInCents={filters.minPriceInCents}
                maxPriceInCents={filters.maxPriceInCents}
            />

            <div className="flex flex-wrap items-center gap-3 sm:col-span-full">
                <Button type="submit">Filtrar</Button>
                <Button asChild variant="outline">
                    <Link href={basePath}>Limpar filtros</Link>
                </Button>
            </div>
        </Form>
    );
}
