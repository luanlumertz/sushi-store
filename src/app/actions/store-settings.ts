"use server";

import { revalidatePath } from "next/cache";
import type { CheckoutAddress } from "@/schemas/checkout";
import type { StoreSettingsInput } from "@/schemas/store-settings";
import { updateStoreLocation, updateStoreSettings } from "@/services/store/store-settings";

function revalidateStoreSettingsPaths() {
    revalidatePath("/admin/configuracoes");
    revalidatePath("/");
}

export async function updateStoreSettingsAction(data: StoreSettingsInput): Promise<void> {
    await updateStoreSettings(data);
    revalidateStoreSettingsPaths();
}

export async function updateStoreLocationAction(data: CheckoutAddress): Promise<void> {
    await updateStoreLocation(data);
    revalidateStoreSettingsPaths();
}
