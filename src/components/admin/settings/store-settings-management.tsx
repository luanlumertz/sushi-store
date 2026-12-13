import {
    updateDemoStoreDeliverySettingsAction,
    updateDemoStoreLocationAction,
    updateDemoStoreSettingsAction,
} from "@/app/actions/demo/store-settings";
import {
    updateStoreDeliverySettingsAction,
    updateStoreLocationAction,
    updateStoreSettingsAction,
} from "@/app/actions/store/settings";
import { AdminPageHeading } from "@/components/admin/admin-page-heading";
import { StoreSettingsForm } from "@/components/admin/settings/store-settings-form";
import { StoreLocationForm } from "@/components/admin/settings/store-location-form";
import { StoreDeliveryForm } from "@/components/admin/settings/store-delivery-form";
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
    const saveDeliveryAction = isStore
        ? updateStoreDeliverySettingsAction
        : updateDemoStoreDeliverySettingsAction.bind(null, settings.contextId);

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
            <div
                key={settings.contextId}
                className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(240px,1fr)]"
            >
                <StoreLocationForm location={settings.location} saveAction={saveLocationAction} />
                <StoreDeliveryForm
                    settings={{
                        deliveryBaseFeeInCents: settings.delivery.baseFeeInCents,
                        deliveryIncludedDistanceInMeters:
                            settings.delivery.includedDistanceInMeters,
                        deliveryExtraFeePerKmInCents: settings.delivery.extraFeePerKmInCents,
                        deliveryMaxDistanceInMeters: settings.delivery.maxDistanceInMeters,
                        deliveryMinimumSubtotalInCents: settings.delivery.minimumSubtotalInCents,
                    }}
                    saveAction={saveDeliveryAction}
                />
                <StoreSettingsForm
                    settings={{ name: settings.name, isOpen: settings.isOpen }}
                    saveAction={saveSettingsAction}
                />
            </div>
        </main>
    );
}
