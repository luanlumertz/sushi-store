import { ChevronDown } from "lucide-react";
import type { ReactNode, Ref } from "react";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/utils/cn";
import { formatPriceParam } from "@/utils/search-params/price-range-params";

type Props = {
    minPriceInCents?: number;
    maxPriceInCents?: number;
    hasOtherFilters?: boolean;
    children?: ReactNode;
    gridClassName?: string;
    description?: string;
    ref?: Ref<HTMLDetailsElement>;
};

export function AdminAdditionalFilters({
    minPriceInCents,
    maxPriceInCents,
    hasOtherFilters,
    children,
    gridClassName,
    description,
    ref,
}: Props) {
    return (
        <details
            ref={ref}
            className="group col-span-full @container"
            open={hasOtherFilters || minPriceInCents !== undefined || maxPriceInCents !== undefined}
        >
            <summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-2 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                Mais filtros
                <ChevronDown aria-hidden="true" className="size-4 group-open:rotate-180" />
            </summary>
            <div className={cn("mt-2 grid gap-4 sm:grid-cols-2", gridClassName)}>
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
            {description && <p className="mt-3 text-xs text-muted-foreground">{description}</p>}
        </details>
    );
}
