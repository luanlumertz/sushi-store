import "server-only";

import z from "zod";
import { calculateDeliveryFee } from "@/rules/calculate-delivery-fee";
import { assertDeliveryMinimum } from "@/rules/delivery-minimum";
import { resolveAddressLocation, resolvePinnedAddress } from "@/services/delivery/geocoding";
import { getDrivingRouteDistance } from "@/lib/geoapify/routing";
import { getDemoStoreSettings } from "@/services/store/store-settings";
import { deliveryAddressSchema } from "@/schemas/address";

export async function getDemoDeliveryQuote(
    expectedContextId: string,
    input: unknown,
    subtotalInCents: number,
) {
    const contextId = z.uuid().parse(expectedContextId);
    const settings = await getDemoStoreSettings();

    if (settings.contextId !== contextId) {
        throw new Error("A demonstração mudou. Atualize a página antes de continuar.");
    }

    if (!settings.isOpen) {
        throw new Error("O restaurante está fechado no momento.");
    }

    assertDeliveryMinimum(subtotalInCents, settings.delivery.minimumSubtotalInCents);

    if (!settings.location) {
        throw new Error("A localização do restaurante ainda não foi configurada.");
    }

    const address = deliveryAddressSchema.parse(input);
    const location = address.withoutNumber
        ? await resolvePinnedAddress(address)
        : await resolveAddressLocation(address);
    const destination = { ...location, address };

    const distanceInMeters = await getDrivingRouteDistance(
        {
            latitude: settings.location.latitude,
            longitude: settings.location.longitude,
        },
        destination.coordinates,
    );

    const currentSettings = await getDemoStoreSettings();

    if (currentSettings.contextId !== contextId) {
        throw new Error("A demonstração mudou. Atualize a página antes de continuar.");
    }

    if (!currentSettings.isOpen) {
        throw new Error("O restaurante está fechado no momento.");
    }

    const locationChanged =
        JSON.stringify(currentSettings.location) !== JSON.stringify(settings.location);

    const deliverySettingsChanged =
        JSON.stringify(currentSettings.delivery) !== JSON.stringify(settings.delivery);

    if (locationChanged || deliverySettingsChanged) {
        throw new Error("As configurações de entrega mudaram. Faça uma nova revisão do pedido.");
    }

    const feeInCents = calculateDeliveryFee(distanceInMeters, currentSettings.delivery);

    return {
        contextId,
        origin: settings.location,
        destination,
        distanceInMeters,
        feeInCents,
    };
}
