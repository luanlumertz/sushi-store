import Link from "next/link";
import {
    updateDemoStoreLocationAction,
    updateDemoStoreSettingsAction,
} from "@/app/actions/demo-store-settings";
import { updateStoreLocationAction, updateStoreSettingsAction } from "@/app/actions/store-settings";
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
        <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8">
            <header className="space-y-2">
                <h1 className="text-2xl font-semibold">
                    Configurações da {isStore ? "Loja" : "Demo"}
                </h1>
                <p className="text-sm text-muted-foreground">
                    {isStore
                        ? "As alterações afetam as informações públicas da Loja."
                        : "Configurações exclusivas desta demonstração."}
                </p>
                <Link
                    href={isStore ? "/admin" : "/demo"}
                    className="inline-block text-sm underline"
                >
                    {isStore ? "Voltar para a administração" : "Voltar para a Demo"}
                </Link>
            </header>

            <StoreSettingsForm
                key={`settings:${settings.contextId}`}
                settings={{
                    name: settings.name,
                    isOpen: settings.isOpen,
                    deliveryBaseFeeInCents: settings.delivery.baseFeeInCents,
                    deliveryIncludedDistanceInMeters: settings.delivery.includedDistanceInMeters,
                    deliveryExtraFeePerKmInCents: settings.delivery.extraFeePerKmInCents,
                    deliveryMaxDistanceInMeters: settings.delivery.maxDistanceInMeters,
                }}
                saveAction={saveSettingsAction}
            />
            <StoreLocationForm
                key={`location:${settings.contextId}`}
                location={settings.location}
                saveAction={saveLocationAction}
            />
        </main>
    );
}
