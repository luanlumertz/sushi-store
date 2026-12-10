import Form from "next/form";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { orderStatusLabels } from "@/data/order-status-labels";
import type { AdminOrderFilters } from "@/schemas/order";

type Props = { filters: AdminOrderFilters; basePath: string };

export function OrderFilters({ filters, basePath }: Props) {
    return (
        <Form
            action={basePath}
            scroll={false}
            className="grid gap-4 rounded-lg border p-4 md:grid-cols-3"
        >
            <Field>
                <FieldLabel htmlFor="order-filter-status">Status do pedido</FieldLabel>
                <select
                    id="order-filter-status"
                    name="status"
                    defaultValue={filters.status ?? ""}
                    className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                >
                    <option value="">Todos os status</option>
                    {Object.entries(orderStatusLabels).map(([status, label]) => (
                        <option key={status} value={status}>
                            {label}
                        </option>
                    ))}
                </select>
            </Field>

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

            <p className="text-sm text-muted-foreground md:col-span-3">
                Período pela data de criação do pedido, no horário de Brasília. O dia final está
                incluído.
            </p>

            <div className="flex items-center gap-3 md:col-span-3">
                <Button type="submit">Filtrar</Button>
                <Link href={basePath} className="text-sm underline">
                    Limpar filtros
                </Link>
            </div>
        </Form>
    );
}
