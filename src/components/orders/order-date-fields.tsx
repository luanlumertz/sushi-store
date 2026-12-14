import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const dateFields = [
    { name: "dateFrom", id: "order-filter-from", label: "Data inicial" },
    { name: "dateTo", id: "order-filter-to", label: "Data final" },
] as const;

type OrderDateFieldsProps = {
    dateFrom?: string;
    dateTo?: string;
    onChange?: (name: "dateFrom" | "dateTo", value: string) => void;
};

export function OrderDateFields({ dateFrom, dateTo, onChange }: OrderDateFieldsProps) {
    const dates = { dateFrom, dateTo };

    return dateFields.map(({ name, id, label }) => (
        <Field key={name}>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <Input
                id={id}
                name={name}
                type="date"
                min="0001-01-01"
                max="9999-12-31"
                value={onChange ? (dates[name] ?? "") : undefined}
                defaultValue={onChange ? undefined : (dates[name] ?? "")}
                onChange={onChange ? (event) => onChange(name, event.target.value) : undefined}
            />
        </Field>
    ));
}
