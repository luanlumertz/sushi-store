import Form from "next/form";
import Link from "next/link";
import { AdminFilterSelect } from "@/components/admin/admin-filter-select";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { orderStatusLabels } from "@/data/order-status-labels";
import type { AdminOrderFilters } from "@/schemas/order";

type Props = { filters: AdminOrderFilters; basePath: string };

export function OrderFilters({ filters, basePath }: Props) {
    return (
        <Form action={basePath} scroll={false} className="grid gap-4 sm:grid-cols-3">
            <AdminFilterSelect
                id="order-filter-status"
                name="status"
                label="Status do pedido"
                value={filters.status}
                allLabel="Todos os status"
                options={Object.entries(orderStatusLabels)}
            />

            <Field>
                <FieldLabel htmlFor="order-filter-from">Data inicial</FieldLabel>
                <Input
                    id="order-filter-from"
                    name="dateFrom"
                    type="date"
                    min="0001-01-01"
                    max="9999-12-31"
                    defaultValue={filters.dateFrom ?? ""}
                />
            </Field>

            <Field>
                <FieldLabel htmlFor="order-filter-to">Data final</FieldLabel>
                <Input
                    id="order-filter-to"
                    name="dateTo"
                    type="date"
                    min="0001-01-01"
                    max="9999-12-31"
                    defaultValue={filters.dateTo ?? ""}
                />
            </Field>

            <p className="text-xs text-muted-foreground sm:col-span-3">
                Período pela data de criação do pedido, incluindo o dia final.
            </p>

            <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
                <Button type="submit">Filtrar</Button>
                <Button asChild variant="outline">
                    <Link href={basePath}>Limpar filtros</Link>
                </Button>
            </div>
        </Form>
    );
}
