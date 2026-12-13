"use server";

import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { getCurrentStoreAdmin } from "@/lib/auth/store-admin-session";
import { lookupPostalCode } from "@/lib/viacep";
import { postalCodeSchema } from "@/schemas/store-settings";

export async function lookupPostalCodeAction(input: string) {
    const postalCode = postalCodeSchema.safeParse(input);
    if (!postalCode.success) {
        return { ok: false, message: "Informe um CEP com 8 dígitos." } as const;
    }

    if (!(await getCurrentStoreAdmin()) && !(await getCurrentDemoSession())) {
        return { ok: false, message: "Atualize a página para consultar o CEP novamente." } as const;
    }

    return lookupPostalCode(postalCode.data);
}
