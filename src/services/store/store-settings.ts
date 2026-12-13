import "server-only";

import { storeSettingsSelect } from "@/services/store/store-settings-select";

import z from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { STORE_CONTEXT_ID } from "@/data/store-context";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { requireStoreAdmin } from "@/lib/auth/store-admin-session";
import {
    deliverySettingsInputSchema,
    storeLocationInputSchema,
    storeSettingsInputSchema,
    type DeliverySettingsInput,
    type StoreSettingsInput,
} from "@/schemas/store-settings";
import { resolveAddressLocation } from "@/services/delivery/geocoding";

type SettingsWriteScope =
    { type: "STORE"; adminId: string } | { type: "DEMO"; contextId: string; sessionId: string };

type SettingsReadScope = SettingsWriteScope | { type: "STORE"; adminId?: undefined };

async function getDemoSettingsScope(expectedContextId?: string): Promise<SettingsWriteScope> {
    const session = await getCurrentDemoSession();
    if (!session) throw new Error("Nenhuma sessão Demo válida encontrada.");

    if (expectedContextId !== undefined && session.contextId !== expectedContextId) {
        throw new Error("A demonstração mudou. Atualize a página antes de salvar.");
    }

    return { type: "DEMO", contextId: session.contextId, sessionId: session.id };
}

async function getStoreAdminSettingsScope(): Promise<SettingsWriteScope> {
    const admin = await requireStoreAdmin();
    return { type: "STORE", adminId: admin.id };
}

function settingsContextWhere(scope: SettingsReadScope): Prisma.DataContextWhereUniqueInput {
    if (scope.type === "STORE") {
        return {
            id_type: { id: STORE_CONTEXT_ID, type: "STORE" },
            users: scope.adminId ? { some: { id: scope.adminId, role: "ADMIN" } } : undefined,
        };
    }

    // Recalcula a validade também ao salvar, depois de uma possível consulta ao Geoapify.
    return {
        id_type: { id: scope.contextId, type: "DEMO" },
        demoSession: { is: { id: scope.sessionId, expiresAt: { gt: new Date() } } },
    };
}

async function readSettings(scope: SettingsReadScope) {
    const { prisma } = await import("@/lib/prisma");
    const context = await prisma.dataContext.findUnique({
        where: settingsContextWhere(scope),
        select: {
            id: true,
            storeSettings: {
                select: storeSettingsSelect,
            },
        },
    });

    if (!context) throw new Error("Configurações do restaurante indisponíveis.");

    return {
        contextId: context.id,
        name: context.storeSettings?.name ?? "Sushi Store",
        isOpen: context.storeSettings?.isOpen ?? true,
        location: context.storeSettings?.location ?? null,
        delivery: {
            baseFeeInCents: context.storeSettings?.deliveryBaseFeeInCents ?? 600,
            includedDistanceInMeters:
                context.storeSettings?.deliveryIncludedDistanceInMeters ?? 3000,
            extraFeePerKmInCents: context.storeSettings?.deliveryExtraFeePerKmInCents ?? 200,
            maxDistanceInMeters: context.storeSettings?.deliveryMaxDistanceInMeters ?? 10000,
            minimumSubtotalInCents: context.storeSettings?.deliveryMinimumSubtotalInCents ?? 0,
        },
    };
}

export type StoreSettingsSnapshot = Awaited<ReturnType<typeof readSettings>>;

async function saveSettings(
    scope: SettingsWriteScope,
    data: StoreSettingsInput | DeliverySettingsInput,
): Promise<void> {
    const { prisma } = await import("@/lib/prisma");

    await prisma.dataContext.update({
        where: settingsContextWhere(scope),
        data: { storeSettings: { upsert: { create: data, update: data } } },
        select: { id: true },
    });
}

async function saveLocation(scope: SettingsWriteScope, input: unknown): Promise<void> {
    const { postalCode, ...address } = storeLocationInputSchema.parse(input);
    const location = await resolveAddressLocation(address);
    const locationData = {
        ...location.address,
        complement: location.address.complement || null,
        postalCode: postalCode ?? null,
        formattedAddress: location.formattedAddress,
        latitude: location.coordinates.latitude,
        longitude: location.coordinates.longitude,
    };
    const { prisma } = await import("@/lib/prisma");

    await prisma.dataContext.update({
        where: settingsContextWhere(scope),
        data: {
            storeSettings: {
                upsert: {
                    create: { location: { create: locationData } },
                    update: {
                        location: { upsert: { create: locationData, update: locationData } },
                    },
                },
            },
        },
        select: { id: true },
    });
}

export async function getStoreSettings() {
    return readSettings({ type: "STORE" });
}

export async function getStoreAdminSettings() {
    return readSettings(await getStoreAdminSettingsScope());
}

export async function updateStoreSettings(input: unknown): Promise<void> {
    return saveSettings(await getStoreAdminSettingsScope(), storeSettingsInputSchema.parse(input));
}

export async function updateStoreDeliverySettings(input: unknown): Promise<void> {
    return saveSettings(
        await getStoreAdminSettingsScope(),
        deliverySettingsInputSchema.parse(input),
    );
}

export async function updateStoreLocation(input: unknown): Promise<void> {
    return saveLocation(await getStoreAdminSettingsScope(), input);
}

export async function getDemoStoreSettings() {
    return readSettings(await getDemoSettingsScope());
}

export async function updateDemoStoreSettings(
    expectedContextId: string,
    input: unknown,
): Promise<void> {
    return saveSettings(
        await getDemoSettingsScope(z.uuid().parse(expectedContextId)),
        storeSettingsInputSchema.parse(input),
    );
}

export async function updateDemoStoreDeliverySettings(
    expectedContextId: string,
    input: unknown,
): Promise<void> {
    return saveSettings(
        await getDemoSettingsScope(z.uuid().parse(expectedContextId)),
        deliverySettingsInputSchema.parse(input),
    );
}

export async function updateDemoStoreLocation(
    expectedContextId: string,
    input: unknown,
): Promise<void> {
    return saveLocation(await getDemoSettingsScope(z.uuid().parse(expectedContextId)), input);
}
