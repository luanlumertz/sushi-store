import "server-only";

import {
    addressSchema,
    postalCodeSchema,
    type Address,
    type DeliveryAddressWithoutNumber,
    type DeliveryPinAddressDraft,
} from "@/schemas/address";
import type { Coordinates } from "@/schemas/location";
import { brazilianStateNames } from "@/data/brazilian-states";
import {
    reverseMapLocation,
    searchAddressLocations,
    searchMapLocations,
} from "@/lib/geoapify/geocoding";

export class DeliveryPinError extends Error {}

function normalizeAddressPart(value: string | undefined) {
    return (value ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
        .replace(/\s+/g, " ");
}

function normalizeStreet(value: string) {
    const streetTypes: Record<string, string> = {
        av: "avenida",
        r: "rua",
        al: "alameda",
        tv: "travessa",
        trav: "travessa",
        estr: "estrada",
        rod: "rodovia",
    };
    return normalizeAddressPart(value).replace(
        /^(av|r|al|tv|trav|estr|rod)\.? /,
        (_, type: string) => `${streetTypes[type]} `,
    );
}

function getStateCode(
    code: string | undefined,
    name: string | undefined,
): Address["state"] | undefined {
    const parsed = addressSchema.shape.state.safeParse(normalizeAddressPart(code));
    if (parsed.success) return parsed.data;
    return addressSchema.shape.state.options.find(
        (state) => normalizeAddressPart(brazilianStateNames[state]) === normalizeAddressPart(name),
    );
}

export async function findDeliveryMapCenter(draft: DeliveryPinAddressDraft) {
    if (!draft.city || !draft.state) return null;
    const query = [
        draft.street,
        draft.district,
        draft.city,
        brazilianStateNames[draft.state],
        "Brasil",
    ]
        .filter(Boolean)
        .join(", ");
    const matches = await searchMapLocations(query);
    const place = matches.find(
        (result) =>
            result.country_code === "br" &&
            normalizeAddressPart(result.city) === normalizeAddressPart(draft.city) &&
            getStateCode(result.state_code, result.state) === draft.state,
    );
    return place ? { latitude: place.lat, longitude: place.lon } : null;
}

export async function checkDeliveryPin(pin: Coordinates, draft: DeliveryPinAddressDraft) {
    const place = await reverseMapLocation(pin);
    const state = getStateCode(place?.state_code, place?.state);
    const city = place?.city?.trim();
    const street = place?.street?.trim();

    // O geocodificador pode retornar o endereço mais próximo de um ponto sem acesso pela rua.
    if (
        !place ||
        place.country_code !== "br" ||
        (place.distance ?? Infinity) > 100 ||
        !city ||
        !street ||
        !state
    ) {
        throw new DeliveryPinError(
            "Não foi possível confirmar uma rua perto do pino. Marque a entrada do imóvel junto à rua.",
        );
    }

    if (
        (draft.city && normalizeAddressPart(draft.city) !== normalizeAddressPart(city)) ||
        (draft.state && draft.state !== state)
    ) {
        throw new DeliveryPinError(
            `O pino está em ${city}/${state.toUpperCase()}. Ajuste o ponto ou confira a cidade e o estado do endereço.`,
        );
    }
    if (draft.street && normalizeStreet(draft.street) !== normalizeStreet(street)) {
        throw new DeliveryPinError(
            `A rua encontrada perto do pino foi ${street}. Ajuste o ponto ou confira o nome da rua.`,
        );
    }

    const districts = [place.suburb, place.district].filter((value): value is string =>
        Boolean(value?.trim()),
    );
    const postcode = postalCodeSchema.safeParse(place.postcode);
    const postalCode = postcode.success ? postcode.data : undefined;
    const warnings: string[] = [];
    if (
        draft.district &&
        districts.length &&
        !districts.some(
            (district) => normalizeAddressPart(district) === normalizeAddressPart(draft.district),
        )
    ) {
        warnings.push(
            `Bairro encontrado no mapa: ${districts[0]}. Confira se o bairro informado está correto.`,
        );
    }
    if (postalCode && draft.postalCode && postalCode !== draft.postalCode) {
        warnings.push(
            `CEP encontrado perto do pino: ${postalCode.replace(/^(\d{5})(\d)/, "$1-$2")}. Confira o CEP informado.`,
        );
    }
    const suggestion: DeliveryPinAddressDraft = {
        street,
        city,
        state,
        district: districts[0],
        postalCode,
    };
    return { suggestion, warnings };
}

export async function resolvePinnedAddress(address: DeliveryAddressWithoutNumber) {
    await checkDeliveryPin(address.pin, address);
    return {
        address,
        formattedAddress: `${address.street}, s/n — ${address.district}, ${address.city}/${address.state.toUpperCase()}`,
        coordinates: address.pin,
    };
}

export async function resolveAddressLocation(input: unknown) {
    const address = addressSchema.parse(input);
    const candidates = await searchAddressLocations(address);
    const minimumConfidence = 0.95;

    const matches = candidates.filter((candidate) => {
        // A API pode omitir a sigla; nesse caso, confere o nome completo do estado.
        const sameState = candidate.stateCode?.trim()
            ? normalizeAddressPart(candidate.stateCode) === address.state
            : normalizeAddressPart(candidate.stateName) ===
              normalizeAddressPart(brazilianStateNames[address.state]);

        const sameAddress =
            normalizeAddressPart(candidate.street) === normalizeAddressPart(address.street) &&
            normalizeAddressPart(candidate.number) === normalizeAddressPart(address.number) &&
            normalizeAddressPart(candidate.city) === normalizeAddressPart(address.city) &&
            sameState;

        const preciseLocation =
            candidate.resultType === "building" || candidate.resultType === "amenity";

        const adequateBuildingConfidence =
            candidate.buildingConfidence === undefined ||
            candidate.buildingConfidence >= minimumConfidence;

        return (
            sameAddress &&
            preciseLocation &&
            candidate.matchType === "full_match" &&
            candidate.confidence >= minimumConfidence &&
            adequateBuildingConfidence
        );
    });

    const uniqueMatches = [
        ...new Map(
            matches.map((match) => [
                `${match.coordinates.latitude}:${match.coordinates.longitude}`,
                match,
            ]),
        ).values(),
    ];

    const [location, ...otherLocations] = uniqueMatches;

    if (!location) {
        throw new Error(
            "Não foi possível localizar o endereço com precisão. Confira a rua, o número, a cidade e o estado.",
        );
    }

    if (otherLocations.length > 0) {
        throw new Error(
            "O endereço corresponde a mais de uma localização. Revise os dados para tornar a busca mais específica.",
        );
    }

    return {
        address,
        formattedAddress: location.formattedAddress,
        coordinates: location.coordinates,
    };
}
