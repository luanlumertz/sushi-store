import Form from "next/form";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { cancellationRequestStatusLabels } from "@/data/order-status-labels";
import type { AdminCancellationFilters } from "@/schemas/admin-cancellation";

type Props = { basePath: string; filters: AdminCancellationFilters };

export function CancellationFilters({ basePath, filters }: Props) {
    return (
        <Form action={basePath} scroll={false} className="space-y-4 rounded-lg border p-4">
            <Field>
                <FieldLabel htmlFor="cancellation-filter-status">
                    Situação da solicitação
                </FieldLabel>
                <select
                    id="cancellation-filter-status"
                    name="status"
                    defaultValue={filters.status ?? ""}
                    className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                >
                    <option value="">Todas as situações</option>
                    {Object.entries(cancellationRequestStatusLabels).map(([status, label]) => (
                        <option key={status} value={status}>
                            {label}
                        </option>
                    ))}
                </select>
            </Field>
            <div className="flex items-center gap-3">
                <Button type="submit">Filtrar</Button>
                <Link href={basePath} className="text-sm underline">
                    Limpar filtros
                </Link>
            </div>
        </Form>
    );
}
