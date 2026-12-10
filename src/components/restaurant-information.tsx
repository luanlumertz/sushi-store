import { GeoapifyAttribution } from "@/components/geoapify-attribution";
import type { StoreSettingsSnapshot } from "@/services/store/store-settings";
import { StatusBadge } from "@/components/ui/status-badge";

type Props = {
    settings: Pick<StoreSettingsSnapshot, "name" | "isOpen" | "location">;
};

export function RestaurantInformation({ settings }: Props) {
    return (
        <section aria-label="Informações do restaurante" className="section-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="wrap-break-word text-xl font-semibold">{settings.name}</h2>
                <StatusBadge variant={settings.isOpen ? "success" : "warning"}>
                    {settings.isOpen ? "Restaurante aberto" : "Restaurante fechado"}
                </StatusBadge>
            </div>
            {!settings.isOpen && (
                <p className="text-muted-foreground">
                    O cardápio continua disponível para consulta.
                </p>
            )}
            {settings.location && (
                <div className="space-y-2">
                    <h3 className="text-sm font-medium">Endereço do restaurante</h3>
                    <address className="space-y-1 text-sm not-italic text-muted-foreground">
                        <p className="whitespace-pre-wrap wrap-break-word">
                            {settings.location.formattedAddress}
                        </p>
                        {settings.location.complement && (
                            <p className="whitespace-pre-wrap wrap-break-word">
                                Complemento: {settings.location.complement}
                            </p>
                        )}
                    </address>
                    <GeoapifyAttribution />
                </div>
            )}
        </section>
    );
}
