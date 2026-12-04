"use server";

import { revalidatePath } from "next/cache";
import { processDemoOrderAdvances } from "@/services/demo-simulation";

export async function processDemoOrderAdvancesAction(contextId: string) {
    const result = await processDemoOrderAdvances(contextId);

    if (result.advancedOrderIds.length > 0) {
        revalidatePath("/demo/admin/pedidos");

        for (const orderId of result.advancedOrderIds) {
            revalidatePath(`/demo/admin/pedidos/${orderId}`);
            revalidatePath(`/demo/pedidos/${orderId}`);
        }
    }

    return {
        contextId: result.contextId,
        selected: result.selected,
        advanced: result.advancedOrderIds.length,
        skipped: result.skipped,
    };
}
