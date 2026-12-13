import { formatCurrency } from "@/utils/format-currency";

export class DeliveryMinimumError extends Error {}

export function getDeliveryMinimumMessage(subtotalInCents: number, minimumInCents: number) {
    const remainingInCents = minimumInCents - subtotalInCents;
    return remainingInCents > 0
        ? `Adicione mais ${formatCurrency(remainingInCents)} ao carrinho para pedir entrega.`
        : null;
}

export function assertDeliveryMinimum(subtotalInCents: number, minimumInCents: number) {
    const message = getDeliveryMinimumMessage(subtotalInCents, minimumInCents);
    if (message) throw new DeliveryMinimumError(message);
}
