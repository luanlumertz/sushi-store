"use server";

import { revalidatePath } from "next/cache";
import type { ResumeDemoRefundInput, RetryDemoRefundInput } from "@/schemas/refund";
import { resumeDemoRefund } from "@/services/payments/refunds/refund-recovery";
import { retryDemoRefund } from "@/services/payments/refunds/refund-retry";

export async function resumeDemoRefundAction(input: ResumeDemoRefundInput) {
    const result = await resumeDemoRefund(input);

    revalidatePath("/demo/admin/pedidos");
    revalidatePath(`/demo/admin/pedidos/${result.orderId}`);
    revalidatePath(`/demo/pedidos/${result.orderId}`);

    return {
        refundStatus: result.refundStatus,
    };
}

export async function retryDemoRefundAction(input: RetryDemoRefundInput) {
    const result = await retryDemoRefund(input);

    revalidatePath("/demo/admin/pedidos");
    revalidatePath(`/demo/admin/pedidos/${result.orderId}`);
    revalidatePath(`/demo/pedidos/${result.orderId}`);

    return {
        refundStatus: result.refundStatus,
    };
}
