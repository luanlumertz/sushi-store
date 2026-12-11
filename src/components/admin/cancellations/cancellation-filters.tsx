import Form from "next/form";
import Link from "next/link";
import { AdminFilterSelect } from "@/components/admin/admin-filter-select";
import { Button } from "@/components/ui/button";
import { cancellationRequestStatusLabels } from "@/data/order-status-labels";
import type { AdminCancellationFilters } from "@/schemas/admin-cancellation";

type Props = { basePath: string; filters: AdminCancellationFilters };

export function CancellationFilters({ basePath, filters }: Props) {
    return (
        <Form action={basePath} scroll={false} className="flex flex-wrap items-end gap-4">
            <div className="w-full sm:max-w-64">
                <AdminFilterSelect
                    id="cancellation-filter-status"
                    name="status"
                    label="Situação da solicitação"
                    value={filters.status}
                    allLabel="Todas as situações"
                    options={Object.entries(cancellationRequestStatusLabels)}
                />
            </div>
            <div className="flex flex-wrap items-center gap-3">
                <Button type="submit">Filtrar</Button>
                <Button asChild variant="outline">
                    <Link href={basePath}>Limpar filtros</Link>
                </Button>
            </div>
        </Form>
    );
}
