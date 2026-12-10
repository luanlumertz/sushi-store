"use server";

import { revalidatePath } from "next/cache";
import type { AdvanceStoreOrderInput } from "@/schemas/order";
import { advanceStoreOrder } from "@/services/orders/admin-order";

export async function advanceStoreOrderAction(input: AdvanceStoreOrderInput): Promise<void> {
    const order = await advanceStoreOrder(input);

    revalidatePath("/admin");
    revalidatePath("/admin/pedidos");
    revalidatePath(`/admin/pedidos/${order.id}`);
}
