import type { CancellationReason } from "@/generated/prisma/enums";

export const cancellationReasonLabels: Record<CancellationReason, string> = {
    ORDERED_BY_MISTAKE: "Por engano",
    INCORRECT_ADDRESS: "Endereço errado",
    CHANGED_MIND: "Mudei de ideia",
    OTHER: "Outro",
};
