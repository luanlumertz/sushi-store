"use client";

import { useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { lookupPostalCodeAction } from "@/app/actions/postal-code";
import { postalCodeSchema, type Address } from "@/schemas/address";

export function usePostalCodeLookup(form: UseFormReturn<Address>, initialPostalCode = "") {
    const [postalCode, setPostalCode] = useState(initialPostalCode);
    const [error, setError] = useState<string>();
    const [isLookingUp, setIsLookingUp] = useState(false);

    function updatePostalCode(value: string) {
        setPostalCode(value.replace(/\D/g, "").slice(0, 8));
        setError(undefined);
    }

    async function searchPostalCode() {
        if (isLookingUp) return;
        setError(undefined);
        const parsed = postalCodeSchema.safeParse(postalCode);
        if (!parsed.success) {
            setError(parsed.error.issues[0].message);
            return;
        }

        setIsLookingUp(true);
        try {
            const result = await lookupPostalCodeAction(parsed.data);
            if (!result.ok) {
                setError(result.message);
                return;
            }

            const { street, district, city, state } = result.address;
            const options = { shouldDirty: true, shouldValidate: true };
            if (street) form.setValue("street", street, options);
            if (district) form.setValue("district", district, options);
            form.setValue("city", city, options);
            form.setValue("state", state, options);
            toast.success(
                street && district
                    ? "Endereço preenchido. Confira os dados."
                    : "Confira a rua e o bairro e complete os campos que faltarem.",
            );
        } catch {
            setError("Não foi possível consultar o CEP. Preencha o endereço manualmente.");
        } finally {
            setIsLookingUp(false);
        }
    }

    return { postalCode, error, setError, isLookingUp, updatePostalCode, searchPostalCode };
}
