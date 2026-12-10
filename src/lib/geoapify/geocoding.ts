import "server-only";

import z from "zod";
import { checkoutAddressSchema } from "@/schemas/checkout";
import { coordinatesSchema } from "@/schemas/location";

const confidenceSchema = z.number().min(0).max(1);

const geocodingResponseSchema = z.object({
    results: z.array(
        z.object({
            lat: coordinatesSchema.shape.latitude,
            lon: coordinatesSchema.shape.longitude,
            formatted: z.string().min(1),
            country_code: z.literal("br"),
            street: z.string().optional(),
            housenumber: z.string().optional(),
            city: z.string().optional(),
            state_code: z.string().optional(),
            state: z.string().optional(),
            result_type: z.string(),
            rank: z.object({
                confidence: confidenceSchema,
                confidence_building_level: confidenceSchema.optional(),
                match_type: z.string().optional(),
            }),
        }),
    ),
});

export async function searchAddressLocations(input: unknown) {
    const address = checkoutAddressSchema.parse(input);
    const apiKey = process.env.GEOAPIFY_API_KEY?.trim();

    if (!apiKey) {
        throw new Error("O serviço de localização não está configurado.");
    }

    const text = [
        `${address.street}, ${address.number}`,
        address.district,
        address.city,
        address.state.toUpperCase(),
        "Brasil",
    ].join(", ");

    const url = new URL("https://api.geoapify.com/v1/geocode/search");

    url.search = new URLSearchParams({
        text,
        filter: "countrycode:br",
        bias: "countrycode:none",
        lang: "pt",
        format: "json",
        limit: "5",
        apiKey,
    }).toString();

    let payload: unknown;

    try {
        const response = await fetch(url, {
            cache: "no-store",
            signal: AbortSignal.timeout(20000),
        });

        if (!response.ok) {
            throw new Error("Falha na consulta de localização.");
        }

        payload = await response.json();
    } catch {
        throw new Error("Não foi possível consultar o endereço. Tente novamente.");
    }

    const parsed = geocodingResponseSchema.safeParse(payload);

    if (!parsed.success) {
        throw new Error("O serviço de localização retornou uma resposta inválida.");
    }

    return parsed.data.results.map((result) => ({
        formattedAddress: result.formatted,
        coordinates: {
            latitude: result.lat,
            longitude: result.lon,
        },
        street: result.street,
        number: result.housenumber,
        city: result.city,
        stateCode: result.state_code,
        stateName: result.state,
        resultType: result.result_type,
        confidence: result.rank.confidence,
        buildingConfidence: result.rank.confidence_building_level,
        matchType: result.rank.match_type,
    }));
}
