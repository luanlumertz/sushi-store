"use client";

import { useState } from "react";
import { Field, FieldLabel } from "@/components/ui/field";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

export function AdminFilterSelect({
    id,
    name,
    label,
    value,
    allLabel,
    options,
}: {
    id: string;
    name: string;
    label: string;
    value?: string;
    allLabel: string;
    options: [string, string][];
}) {
    const [selection, setSelection] = useState(value ?? "all");

    return (
        <Field>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <Select
                value={selection}
                onValueChange={setSelection}
                name={selection === "all" ? undefined : name}
            >
                <SelectTrigger id={id} className="w-full">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper" align="start">
                    <SelectItem value="all">{allLabel}</SelectItem>
                    {options.map(([option, text]) => (
                        <SelectItem key={option} value={option}>
                            {text}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </Field>
    );
}
