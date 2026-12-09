import { z } from "zod";
import { CancellationRequestStatus, RefundStatus } from "@/generated/prisma/enums";

export const adminCancellationFiltersSchema = z.object({
    status: z
        .enum(CancellationRequestStatus, { error: "Selecione uma situação de solicitação válida." })
        .optional(),
});

export const cancellationListStateSchema = z.object({
    contextId: z.uuid(),
    requests: z.array(
        z.object({
            id: z.uuid(),
            status: z.enum(CancellationRequestStatus),
            updatedAt: z.iso.datetime(),
            orderVersion: z.number().int().nonnegative(),
            orderUpdatedAt: z.iso.datetime(),
            refund: z
                .object({
                    id: z.uuid(),
                    status: z.enum(RefundStatus),
                    updatedAt: z.iso.datetime(),
                })
                .nullable(),
        }),
    ),
});

export type AdminCancellationFilters = z.infer<typeof adminCancellationFiltersSchema>;
export type CancellationListState = z.infer<typeof cancellationListStateSchema>;
