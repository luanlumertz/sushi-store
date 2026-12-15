"use server";

import type { ContextType } from "@/generated/prisma/client";
import { getCustomerContext } from "@/lib/auth/customer-context";
import { getCurrentCustomer } from "@/lib/auth/customer-session";
import { deliveryPinAddressDraftSchema, type DeliveryPinAddressDraft } from "@/schemas/address";
import { coordinatesSchema, type Coordinates } from "@/schemas/location";
import {
    checkDeliveryPin,
    DeliveryPinError,
    findDeliveryMapCenter,
} from "@/services/delivery/geocoding";
import { getDemoStoreSettings, getStoreSettings } from "@/services/store/store-settings";

const sessionChangedMessage = "A sessão mudou ou expirou. Atualize a página.";

async function canUseDeliveryMap(type: ContextType, contextId: string) {
    if (typeof contextId !== "string") return false;
    if (type === "STORE") {
        const customer = await getCurrentCustomer("STORE");
        return customer?.context.contextId === contextId;
    }
    return Boolean(await getCustomerContext(type, contextId));
}

export async function getDeliveryMapCenterAction(
    type: ContextType,
    contextId: string,
    input: DeliveryPinAddressDraft,
) {
    if (!(await canUseDeliveryMap(type, contextId))) {
        return { ok: false as const, message: sessionChangedMessage };
    }
    const draft = deliveryPinAddressDraftSchema.safeParse(input);
    const [preferred, settings] = await Promise.all([
        draft.success ? findDeliveryMapCenter(draft.data).catch(() => null) : null,
        type === "STORE" ? getStoreSettings() : getDemoStoreSettings(),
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

export async function checkDeliveryPinAction(
    type: ContextType,
    contextId: string,
    point: Coordinates,
    input: DeliveryPinAddressDraft,
) {
    if (!(await canUseDeliveryMap(type, contextId))) {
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
