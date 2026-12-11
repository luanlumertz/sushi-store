"use server";

import { revalidatePath } from "next/cache";
import type { Address } from "@/schemas/address";
import type { DeliverySettingsInput, StoreSettingsInput } from "@/schemas/store-settings";
import {
    updateStoreDeliverySettings,
    updateStoreLocation,
    updateStoreSettings,
} from "@/services/store/store-settings";

function revalidateStoreSettingsPaths() {
    revalidatePath("/admin/configuracoes");
    revalidatePath("/");
}

export async function updateStoreSettingsAction(data: StoreSettingsInput): Promise<void> {
    await updateStoreSettings(data);
    revalidateStoreSettingsPaths();
}

export async function updateStoreDeliverySettingsAction(
    data: DeliverySettingsInput,
): Promise<void> {
    await updateStoreDeliverySettings(data);
    revalidateStoreSettingsPaths();
}

export async function updateStoreLocationAction(data: Address): Promise<void> {
    await updateStoreLocation(data);
    revalidateStoreSettingsPaths();
}
