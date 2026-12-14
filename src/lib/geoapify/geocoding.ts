import "server-only";

import z from "zod";
import { addressSchema } from "@/schemas/address";
import { coordinatesSchema, type Coordinates } from "@/schemas/location";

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

const mapLocationSchema = z.object({
    lat: coordinatesSchema.shape.latitude,
    lon: coordinatesSchema.shape.longitude,
    country_code: z.string(),
    street: z.string().optional(),
    city: z.string().optional(),
    state_code: z.string().optional(),
    state: z.string().optional(),
    suburb: z.string().optional(),
    district: z.string().optional(),
    postcode: z.string().optional(),
    distance: z.number().nonnegative().optional(),
});

async function requestLocations(path: "search" | "reverse", params: Record<string, string>) {
    const apiKey = process.env.GEOAPIFY_API_KEY?.trim();

    if (!apiKey) {
        throw new Error("O serviço de localização não está configurado.");
    }

    const url = new URL(`https://api.geoapify.com/v1/geocode/${path}`);
    url.search = new URLSearchParams({ ...params, lang: "pt", format: "json", apiKey }).toString();

    try {
        const response = await fetch(url, {
            cache: "no-store",
            signal: AbortSignal.timeout(20000),
        });

        if (!response.ok) {
            throw new Error("Falha na consulta de localização.");
        }

        return (await response.json()) as unknown;
    } catch {
        throw new Error("Não foi possível consultar o endereço. Tente novamente.");
    }
}

const brazilianSearch = {
    filter: "countrycode:br",
    bias: "countrycode:none",
    limit: "5",
};

export async function searchAddressLocations(input: unknown) {
    const address = addressSchema.parse(input);
    const text = [
        `${address.street}, ${address.number}`,
        address.district,
        address.city,
        address.state.toUpperCase(),
        "Brasil",
    ].join(", ");
    const payload = await requestLocations("search", { ...brazilianSearch, text });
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

export async function searchMapLocations(text: string) {
    const payload = await requestLocations("search", { ...brazilianSearch, text });
    return z.object({ results: z.array(mapLocationSchema) }).parse(payload).results;
}

export async function reverseMapLocation(pin: Coordinates) {
    const payload = await requestLocations("reverse", {
        lat: String(pin.latitude),
        lon: String(pin.longitude),
        limit: "1",
    });
    return z.object({ results: z.array(mapLocationSchema) }).parse(payload).results[0];
}
