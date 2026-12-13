import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formatPriceParam } from "@/utils/search-params/price-range-params";

type Props = {
    minPriceInCents?: number;
    maxPriceInCents?: number;
    hasOtherFilters?: boolean;
    children?: ReactNode;
};

export function AdminAdditionalFilters({
    minPriceInCents,
    maxPriceInCents,
    hasOtherFilters,
    children,
}: Props) {
    return (
        <details
            className="group col-span-full"
            open={hasOtherFilters || minPriceInCents !== undefined || maxPriceInCents !== undefined}
        >
            <summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-2 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                Mais filtros
                <ChevronDown aria-hidden="true" className="size-4 group-open:rotate-180" />
            </summary>
            <div className="mt-2 grid gap-4 sm:grid-cols-2">
                {children}
                <Field>
                    <FieldLabel htmlFor="filter-min-price">Valor mínimo (R$)</FieldLabel>
                    <Input
                        id="filter-min-price"
                        name="minPrice"
                        inputMode="decimal"
                        placeholder="Ex.: 25,00"
                        defaultValue={
                            minPriceInCents === undefined ? "" : formatPriceParam(minPriceInCents)
                        }
                    />
                </Field>
                <Field>
                    <FieldLabel htmlFor="filter-max-price">Valor máximo (R$)</FieldLabel>
                    <Input
                        id="filter-max-price"
                        name="maxPrice"
                        inputMode="decimal"
                        placeholder="Ex.: 80,00"
                        defaultValue={
                            maxPriceInCents === undefined ? "" : formatPriceParam(maxPriceInCents)
                        }
                    />
                </Field>
            </div>
        </details>
    );
}
