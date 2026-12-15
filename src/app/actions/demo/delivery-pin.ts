"use server";

import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { deliveryPinAddressDraftSchema, type DeliveryPinAddressDraft } from "@/schemas/address";
import { coordinatesSchema, type Coordinates } from "@/schemas/location";
import {
    checkDeliveryPin,
    DeliveryPinError,
    findDeliveryMapCenter,
} from "@/services/delivery/geocoding";
import { getDemoStoreSettings } from "@/services/store/store-settings";

const sessionChangedMessage = "A demonstração mudou ou expirou. Atualize a página.";

export async function getDemoDeliveryMapCenterAction(
    contextId: string,
    input: DeliveryPinAddressDraft,
) {
    const session = await getCurrentDemoSession();
    if (!session || session.contextId !== contextId) {
        return { ok: false as const, message: sessionChangedMessage };
    }
    const draft = deliveryPinAddressDraftSchema.safeParse(input);
    const [preferred, settings] = await Promise.all([
        draft.success ? findDeliveryMapCenter(draft.data).catch(() => null) : null,
        getDemoStoreSettings(),
    ]);
    if (settings.contextId !== contextId)
        return { ok: false as const, message: sessionChangedMessage };

    const center = preferred ?? settings.location ?? { latitude: -14.24, longitude: -51.93 };
    return {
        ok: true as const,
        center: { latitude: center.latitude, longitude: center.longitude },
        zoom: preferred ? (draft.data?.street ? 17 : 14) : settings.location ? 14 : 4,
    };
}

export async function checkDemoDeliveryPinAction(
    contextId: string,
    point: Coordinates,
    input: DeliveryPinAddressDraft,
) {
    const session = await getCurrentDemoSession();
    if (!session || session.contextId !== contextId) {
        return { ok: false as const, message: sessionChangedMessage };
    }

    const pin = coordinatesSchema.safeParse(point);
    const draft = deliveryPinAddressDraftSchema.safeParse(input);
    if (!pin.success || !draft.success) {
        return { ok: false as const, message: "Confira o ponto no mapa e os campos do endereço." };
    }

    try {
        return { ok: true as const, ...(await checkDeliveryPin(pin.data, draft.data)) };
    } catch (error) {
        return {
            ok: false as const,
            message:
                error instanceof DeliveryPinError
                    ? error.message
                    : "Não foi possível conferir o ponto no mapa. Tente novamente.",
        };
    }
}
