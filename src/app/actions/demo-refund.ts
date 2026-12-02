"use server";

import { revalidatePath } from "next/cache";
import type { ResumeDemoRefundInput } from "@/schemas/refund";
import { resumeDemoRefund } from "@/services/refund-recovery";

export async function resumeDemoRefundAction(input: ResumeDemoRefundInput) {
    const result = await resumeDemoRefund(input);

    revalidatePath("/demo/admin/pedidos");
    revalidatePath(`/demo/admin/pedidos/${result.orderId}`);
    revalidatePath(`/demo/pedidos/${result.orderId}`);

    return {
        refundStatus: result.refundStatus,
    };
}
