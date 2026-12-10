"use server";

import { revalidatePath } from "next/cache";
import { createDemoOrder } from "@/services/orders/order";
import { advanceDemoOrder } from "@/services/orders/admin-order";
import { cancelUnpaidDemoOrder } from "@/services/orders/cancellations/order-cancellation";
import { linkDemoOrdersToCustomer } from "@/services/orders/order-linking";
import type {
    AdvanceOrderInput,
    CancelUnpaidDemoOrderInput,
    CreateOrderInput,
    DecideDemoOrderCancellationInput,
    RequestPaidDemoOrderCancellationInput,
    LinkDemoOrdersInput,
} from "@/schemas/order";

import {
    rejectDemoOrderCancellationRequest,
    requestPaidDemoOrderCancellation,
} from "@/services/orders/cancellations/order-cancellation-request";
import { approveDemoOrderCancellationRequest } from "@/services/orders/cancellations/order-cancellation-approval";

function revalidateDemoOrderPaths(orderId: string) {
    revalidatePath("/demo");
    revalidatePath("/demo/admin");
    revalidatePath("/demo/admin/cancelamentos");
    revalidatePath("/demo/admin/pedidos");
    revalidatePath("/demo/pedidos");
    revalidatePath(`/demo/admin/pedidos/${orderId}`);
    revalidatePath(`/demo/pedidos/${orderId}`);
}

export async function linkDemoOrdersAction(input: LinkDemoOrdersInput) {
    const result = await linkDemoOrdersToCustomer(input);
    revalidatePath("/demo/pedidos");
    revalidatePath("/demo");
    for (const order of input.orders) {
        revalidatePath(`/demo/pedidos/${order.id}`);
    }
    return result;
}

export async function createDemoOrderAction(input: CreateOrderInput) {
    const order = await createDemoOrder(input);

    revalidatePath("/demo/pedidos");
    revalidatePath("/demo");
    revalidatePath("/demo/admin");
    revalidatePath("/demo/admin/pedidos");

    return order;
}

export async function advanceDemoOrderAction(input: AdvanceOrderInput): Promise<void> {
    const order = await advanceDemoOrder(input);

    revalidateDemoOrderPaths(order.id);
}

export async function cancelUnpaidDemoOrderAction(
    input: CancelUnpaidDemoOrderInput,
): Promise<void> {
    const order = await cancelUnpaidDemoOrder(input);

    revalidateDemoOrderPaths(order.id);
}

export async function requestPaidDemoOrderCancellationAction(
    input: RequestPaidDemoOrderCancellationInput,
): Promise<void> {
    const order = await requestPaidDemoOrderCancellation(input);

    revalidateDemoOrderPaths(order.id);
}

export async function rejectDemoOrderCancellationRequestAction(
    input: DecideDemoOrderCancellationInput,
): Promise<void> {
    const order = await rejectDemoOrderCancellationRequest(input);

    revalidateDemoOrderPaths(order.id);
}

export async function approveDemoOrderCancellationRequestAction(
    input: DecideDemoOrderCancellationInput,
) {
    const result = await approveDemoOrderCancellationRequest(input);

    revalidateDemoOrderPaths(result.orderId);

    return {
        refundStatus: result.refundStatus,
    };
}
