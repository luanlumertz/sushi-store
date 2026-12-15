import type { DeliveryAddress } from "@/schemas/address";
import { cn } from "@/utils/cn";

export function DeliveryAddressText({
    address,
    className,
}: {
    address: DeliveryAddress;
    className?: string;
}) {
    return (
        <address
            className={cn("text-sm wrap-break-word text-muted-foreground not-italic", className)}
        >
            <p>
                {address.street}, {address.withoutNumber ? "s/n" : address.number}
                {address.complement && ` · ${address.complement}`}
            </p>
            <p>
                {address.district} · {address.city}/{address.state.toUpperCase()}
            </p>
            {address.postalCode && <p>CEP {address.postalCode.replace(/^(\d{5})(\d)/, "$1-$2")}</p>}
            {address.withoutNumber && <p>Ponto de referência: {address.reference}</p>}
        </address>
    );
}
