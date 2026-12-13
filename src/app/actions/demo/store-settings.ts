"use server";

import type {
    DeliverySettingsInput,
    StoreLocationInput,
    StoreSettingsInput,
} from "@/schemas/store-settings";
import {
    updateDemoStoreDeliverySettings,
    updateDemoStoreLocation,
    updateDemoStoreSettings,
} from "@/services/store/store-settings";
import { revalidatePath } from "next/cache";

function revalidateDemoStoreSettingsPaths() {
    revalidatePath("/demo/admin/configuracoes");
    revalidatePath("/demo");
}

export async function updateDemoStoreSettingsAction(
    expectedContextId: string,
    data: StoreSettingsInput,
): Promise<void> {
    await updateDemoStoreSettings(expectedContextId, data);
    revalidateDemoStoreSettingsPaths();
}

export async function updateDemoStoreDeliverySettingsAction(
    expectedContextId: string,
    data: DeliverySettingsInput,
): Promise<void> {
    await updateDemoStoreDeliverySettings(expectedContextId, data);
    revalidateDemoStoreSettingsPaths();
}

export async function updateDemoStoreLocationAction(
    expectedContextId: string,
    data: StoreLocationInput,
): Promise<void> {
    await updateDemoStoreLocation(expectedContextId, data);
    revalidateDemoStoreSettingsPaths();
}
