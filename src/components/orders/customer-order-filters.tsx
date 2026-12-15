"use client";

import { useRef, useState } from "react";
import Form from "next/form";
import Link from "next/link";
import { AdminAdditionalFilters } from "@/components/admin/admin-additional-filters";
import { AdminFilterSelect } from "@/components/admin/admin-filter-select";
import { OrderDateFields } from "@/components/orders/order-date-fields";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { orderStatusLabels } from "@/data/order-status-labels";
import type { OrderFilterValues } from "@/schemas/order";

const periodOptions = [
    { value: "today", label: "Hoje", days: 1 },
    { value: "last7", label: "Últimos 7 dias", days: 7 },
    { value: "last30", label: "Últimos 30 dias", days: 30 },
] as const;

function getPresetStart(today: string, days: number) {
    const date = new Date(`${today}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - days + 1);
    return date.toISOString().slice(0, 10);
}

type Props = {
    id: string;
    basePath: string;
    filters: OrderFilterValues;
    today: string;
    hasFilters: boolean;
};

export function CustomerOrderFilters({ id, basePath, filters, today, hasFilters }: Props) {
    const additionalFilters = useRef<HTMLDetailsElement>(null);
    const [dates, setDates] = useState({
        dateFrom: filters.dateFrom ?? "",
        dateTo: filters.dateTo ?? "",
    });
    const [period, setPeriod] = useState<string>(() => {
        if (!filters.dateFrom && !filters.dateTo) return "all";

        return (
            periodOptions.find(
                ({ days }) =>
                    filters.dateTo === today && filters.dateFrom === getPresetStart(today, days),
            )?.value ?? "custom"
        );
    });

    function changePeriod(value: string) {
        setPeriod(value);
        if (value === "custom") {
            if (additionalFilters.current) additionalFilters.current.open = true;
            return;
        }

        const option = periodOptions.find(({ value: preset }) => preset === value);
        setDates(
            option
                ? { dateFrom: getPresetStart(today, option.days), dateTo: today }
                : { dateFrom: "", dateTo: "" },
        );
    }

    return (
        <Form id={id} action={basePath} scroll={false} className="section-card min-w-0 space-y-4">
            <h2 className="text-lg font-semibold">Filtrar pedidos</h2>
            <Field>
                <FieldLabel htmlFor="customer-orders-period">Período</FieldLabel>
                <Select value={period} onValueChange={changePeriod}>
                    <SelectTrigger id="customer-orders-period" className="w-full">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper" align="start">
                        <SelectItem value="all">Todo o período</SelectItem>
                        {periodOptions.map(({ value, label }) => (
                            <SelectItem key={value} value={value}>
                                {label}
                            </SelectItem>
                        ))}
                        <SelectItem value="custom">Personalizado</SelectItem>
                    </SelectContent>
                </Select>
            </Field>

            <AdminFilterSelect
                id="order-filter-status"
                name="status"
                label="Situação"
                value={filters.status}
                allLabel="Todos os status"
                options={Object.entries(orderStatusLabels)}
            />

            <AdminAdditionalFilters
                ref={additionalFilters}
                minPriceInCents={filters.minPriceInCents}
                maxPriceInCents={filters.maxPriceInCents}
                hasOtherFilters={period === "custom" || Boolean(filters.fulfillmentType)}
                gridClassName="sm:grid-cols-1"
            >
                <AdminFilterSelect
                    id="order-filter-fulfillment"
                    name="fulfillmentType"
                    label="Recebimento"
                    value={filters.fulfillmentType}
                    allLabel="Entrega e retirada"
                    options={[
                        ["DELIVERY", "Entrega"],
                        ["PICKUP", "Retirada"],
                    ]}
                />
                <OrderDateFields
                    {...dates}
                    onChange={(name, value) => {
                        setDates({ ...dates, [name]: value });
                        setPeriod("custom");
                    }}
                />
            </AdminAdditionalFilters>

            <Button type="submit" className="w-full">
                Aplicar filtros
            </Button>
            {hasFilters && (
                <Button asChild variant="outline" className="w-full">
                    <Link href={basePath} scroll={false}>
                        Limpar filtros
                    </Link>
                </Button>
            )}
        </Form>
    );
}
