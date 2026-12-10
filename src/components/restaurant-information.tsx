import { GeoapifyAttribution } from "@/components/geoapify-attribution";
import type { StoreSettingsSnapshot } from "@/services/store/store-settings";

type Props = {
    settings: Pick<StoreSettingsSnapshot, "name" | "isOpen" | "location">;
};

export function RestaurantInformation({ settings }: Props) {
    return (
        <section aria-label="Informações do restaurante" className="space-y-3 px-4 py-3">
            <h1 className="wrap-break-word text-xl font-semibold">{settings.name}</h1>
            <p className="text-sm text-muted-foreground">
                {settings.isOpen
                    ? "Restaurante aberto"
                    : "Restaurante fechado — o cardápio continua disponível."}
            </p>
            {settings.location && (
                <div className="space-y-2">
                    <h2 className="text-sm font-medium">Endereço do restaurante</h2>
                    <address className="space-y-1 text-sm not-italic">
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
