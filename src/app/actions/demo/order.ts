"use server";

import { revalidatePath } from "next/cache";
import { DeliveryMinimumError } from "@/rules/delivery-minimum";
import { createDemoOrder } from "@/services/orders/order";
import { DeliveryPinError } from "@/services/delivery/geocoding";
import { advanceDemoOrder } from "@/services/orders/admin-order";
import { cancelUnpaidDemoOrder } from "@/services/orders/cancellations/order-cancellation";
import { linkDemoOrdersToCustomer } from "@/services/orders/order-linking";
import type {
    AdvanceOrderInput,
    CancelUnpaidDemoOrderInput,
    CreateOrderInput,
    DecideDemoOrderCancellationInput,
    RequestPaidDemoOrderCancellationInput,
    RejectDemoOrderCancellationInput,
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
    revalidatePath(`/demo/pedidos/${orderId}/cancelamento`);
    revalidatePath(`/demo/admin/cancelamentos/${orderId}`);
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
    try {
        const order = await createDemoOrder(input);

        revalidatePath("/demo/pedidos");
        revalidatePath("/demo");
        revalidatePath("/demo/admin");
        revalidatePath("/demo/admin/pedidos");

        return order;
    } catch (error) {
        if (error instanceof DeliveryMinimumError || error instanceof DeliveryPinError)
            return { error: error.message };
        throw error;
    }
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
) {
    const order = await requestPaidDemoOrderCancellation(input);

    revalidateDemoOrderPaths(order.id);
    return { requestId: order.cancellationRequestId };
}

export async function rejectDemoOrderCancellationRequestAction(
    input: RejectDemoOrderCancellationInput,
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
