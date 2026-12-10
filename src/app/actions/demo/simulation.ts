"use server";

import { revalidatePath } from "next/cache";
import { processDemoSimulation } from "@/services/demo/demo-simulation";
import type { UpdateDemoSimulationModeInput } from "@/schemas/demo-simulation";
import { updateDemoSimulationMode } from "@/services/demo/demo-simulation-mode";

export async function processDemoSimulationAction(contextId: string) {
    const result = await processDemoSimulation(contextId);
    const changedOrderIds = new Set([...result.approvedOrderIds, ...result.advancedOrderIds]);

    if (changedOrderIds.size > 0) {
        revalidatePath("/demo");
        revalidatePath("/demo/pedidos");
        revalidatePath("/demo/admin");
        revalidatePath("/demo/admin/cancelamentos");
        revalidatePath("/demo/admin/pedidos");

        for (const orderId of changedOrderIds) {
            revalidatePath(`/demo/admin/pedidos/${orderId}`);
            revalidatePath(`/demo/pedidos/${orderId}`);
        }
    }

    return {
        contextId: result.contextId,
        selected: result.selected,
        advanced: result.advancedOrderIds.length,
        approved: result.approvedOrderIds.length,
        skipped: result.skipped,
        failed: result.failed,
    };
}

export async function updateDemoSimulationModeAction(input: UpdateDemoSimulationModeInput) {
    const result = await updateDemoSimulationMode(input);

    revalidatePath("/demo", "layout");

    return {
        contextId: result.session.contextId,
        simulationMode: result.session.simulationMode,
        updatedOrders: result.updatedOrders,
    };
}
