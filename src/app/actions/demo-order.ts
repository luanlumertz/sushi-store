"use server";

import { revalidatePath } from "next/cache";
import type { AdvanceDemoOrderInput, CreateOrderInput } from "@/schemas/order";
import { advanceDemoOrder, createDemoOrder } from "@/services/order";

export async function createDemoOrderAction(input: CreateOrderInput) {
    return createDemoOrder(input);
}

export async function advanceDemoOrderAction(input: AdvanceDemoOrderInput): Promise<void> {
    const order = await advanceDemoOrder(input);

    revalidatePath("/demo/admin/pedidos");
    revalidatePath(`/demo/admin/pedidos/${order.id}`);
    revalidatePath(`/demo/pedidos/${order.id}`);
}
