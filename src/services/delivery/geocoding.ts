import "server-only";

import { checkoutAddressSchema } from "@/schemas/checkout";
import { brazilianStateNames } from "@/data/brazilian-states";
import { searchAddressLocations } from "@/lib/geoapify/geocoding";

function normalizeAddressPart(value: string | undefined) {
    return (value ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
        .replace(/\s+/g, " ");
}

export async function resolveAddressLocation(input: unknown) {
    const address = checkoutAddressSchema.parse(input);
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
