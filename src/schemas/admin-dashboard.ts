import { z } from "zod";
import { FulfillmentType } from "@/generated/prisma/enums";
import { orderTrackingStateSchema } from "@/schemas/order";

const adminDashboardOrderSchema = orderTrackingStateSchema
    .pick({ id: true, status: true, paymentStatus: true })
    .extend({
        customerName: z.string(),
        fulfillmentType: z.enum(FulfillmentType),
        totalInCents: z.number().int().nonnegative(),
        createdAt: z.iso.datetime(),
    });

export const adminDashboardStateSchema = z.object({
    contextId: z.uuid(),
    totalOrders: z.number().int().nonnegative(),
    receivedOrders: z.number().int().nonnegative(),
    preparingOrders: z.number().int().nonnegative(),
    completedOrders: z.number().int().nonnegative(),
    pendingCancellationRequests: z.number().int().nonnegative(),
    recentPendingCancellations: z.array(
        z.object({
            id: z.uuid(),
            createdAt: z.iso.datetime(),
            order: adminDashboardOrderSchema.pick({
                id: true,
                customerName: true,
                status: true,
                totalInCents: true,
            }),
        }),
    ),
    paidSalesInCents: z.number().int().nonnegative(),
    recentOrders: z.array(adminDashboardOrderSchema),
});

export type AdminDashboardState = z.infer<typeof adminDashboardStateSchema>;
export type AdminDashboardOrder = z.infer<typeof adminDashboardOrderSchema>;
