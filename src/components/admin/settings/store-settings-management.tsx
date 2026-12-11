import {
    updateDemoStoreLocationAction,
    updateDemoStoreSettingsAction,
} from "@/app/actions/demo/store-settings";
import { updateStoreLocationAction, updateStoreSettingsAction } from "@/app/actions/store/settings";
import { AdminPageHeading } from "@/components/admin/admin-page-heading";
import { StoreSettingsForm } from "@/components/admin/settings/store-settings-form";
import { StoreLocationForm } from "@/components/admin/settings/store-location-form";
import type { StoreSettingsSnapshot } from "@/services/store/store-settings";

type Props = { mode: "STORE" | "DEMO"; settings: StoreSettingsSnapshot };

export function StoreSettingsManagement({ mode, settings }: Props) {
    const isStore = mode === "STORE";
    const saveSettingsAction = isStore
        ? updateStoreSettingsAction
        : updateDemoStoreSettingsAction.bind(null, settings.contextId);
    const saveLocationAction = isStore
        ? updateStoreLocationAction
        : updateDemoStoreLocationAction.bind(null, settings.contextId);

    return (
        <main className="space-y-6 px-5 py-6 sm:p-8">
            <AdminPageHeading
                title="Configurações do restaurante"
                description={
                    isStore
                        ? "Gerencie os dados, o funcionamento e a área de entrega da Loja."
                        : "Gerencie o restaurante fictício e as entregas desta sessão."
                }
            />
            <StoreSettingsForm
                key={settings.contextId}
                settings={{
                    name: settings.name,
                    isOpen: settings.isOpen,
                    deliveryBaseFeeInCents: settings.delivery.baseFeeInCents,
                    deliveryIncludedDistanceInMeters: settings.delivery.includedDistanceInMeters,
                    deliveryExtraFeePerKmInCents: settings.delivery.extraFeePerKmInCents,
                    deliveryMaxDistanceInMeters: settings.delivery.maxDistanceInMeters,
                }}
                saveAction={saveSettingsAction}
                locationCard={
                    <StoreLocationForm
                        location={settings.location}
                        saveAction={saveLocationAction}
                    />
                }
            />
        </main>
    );
}
