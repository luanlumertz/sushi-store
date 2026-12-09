import { z } from "zod";

export const adminDashboardStateSchema = z.object({
    contextId: z.uuid(),
    totalOrders: z.number().int().nonnegative(),
    receivedOrders: z.number().int().nonnegative(),
    preparingOrders: z.number().int().nonnegative(),
    completedOrders: z.number().int().nonnegative(),
    pendingCancellationRequests: z.number().int().nonnegative(),
});

export type AdminDashboardState = z.infer<typeof adminDashboardStateSchema>;
