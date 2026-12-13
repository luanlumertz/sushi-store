import "server-only";

import z from "zod";
import { addressSchema } from "@/schemas/address";

const viaCepResponseSchema = z.union([
    z.object({ erro: z.union([z.literal(true), z.literal("true")]) }),
    z.object({
        logradouro: z.string().trim().optional(),
        bairro: z.string().trim().optional(),
        localidade: z.string().trim().min(1),
        uf: z.string().trim().toLowerCase().pipe(addressSchema.shape.state),
    }),
]);

export async function lookupPostalCode(postalCode: string) {
    try {
        const response = await fetch(`https://viacep.com.br/ws/${postalCode}/json/`, {
            signal: AbortSignal.timeout(6000),
        });
        if (!response.ok) throw new Error("Falha na consulta ao ViaCEP.");

        const result = viaCepResponseSchema.parse(await response.json());
        if ("erro" in result) {
            return {
                ok: false,
                message: "CEP não encontrado. Confira o código ou preencha o endereço manualmente.",
            } as const;
        }

        return {
            ok: true,
            address: {
                street: result.logradouro,
                district: result.bairro,
                city: result.localidade,
                state: result.uf,
            },
        } as const;
    } catch {
        return {
            ok: false,
            message:
                "Não foi possível consultar o CEP. Tente novamente ou preencha o endereço manualmente.",
        } as const;
    }
}
