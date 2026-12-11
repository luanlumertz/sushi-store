"use client";

import { useWatch, type FieldValues, type UseFormReturn } from "react-hook-form";
import type { ZodType } from "zod";

export function useFormChanges<Values extends FieldValues>(
    form: UseFormReturn<Values>,
    schema: ZodType<Values>,
) {
    const values = useWatch({ control: form.control });
    const { defaultValues, isDirty } = form.formState;
    const saved = schema.safeParse(defaultValues);
    const current = schema.safeParse(values);

    // Compara os valores normalizados, como centavos e textos sem espaços nas pontas.
    if (saved.success && current.success) {
        return JSON.stringify(saved.data) !== JSON.stringify(current.data);
    }

    return isDirty;
}
