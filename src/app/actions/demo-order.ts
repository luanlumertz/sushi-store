"use server";

import { revalidatePath } from "next/cache";
import { advanceDemoOrder, createDemoOrder } from "@/services/order";
import { cancelUnpaidDemoOrder } from "@/services/order-cancellation";
import type {
    AdvanceDemoOrderInput,
    CancelUnpaidDemoOrderInput,
    CreateOrderInput,
    DecideDemoOrderCancellationInput,
    RequestPaidDemoOrderCancellationInput,
} from "@/schemas/order";
import {
    rejectDemoOrderCancellationRequest,
    requestPaidDemoOrderCancellation,
} from "@/services/order-cancellation-request";

export async function createDemoOrderAction(input: CreateOrderInput) {
    return createDemoOrder(input);
}

export async function advanceDemoOrderAction(input: AdvanceDemoOrderInput): Promise<void> {
    const order = await advanceDemoOrder(input);

    revalidatePath("/demo/admin/pedidos");
    revalidatePath(`/demo/admin/pedidos/${order.id}`);
    revalidatePath(`/demo/pedidos/${order.id}`);
}

export async function cancelUnpaidDemoOrderAction(
    input: CancelUnpaidDemoOrderInput,
): Promise<void> {
    const order = await cancelUnpaidDemoOrder(input);

    revalidatePath("/demo/admin/pedidos");
    revalidatePath(`/demo/admin/pedidos/${order.id}`);
    revalidatePath(`/demo/pedidos/${order.id}`);
}

export async function requestPaidDemoOrderCancellationAction(
    input: RequestPaidDemoOrderCancellationInput,
): Promise<void> {
    const order = await requestPaidDemoOrderCancellation(input);

    revalidatePath("/demo/admin/pedidos");
    revalidatePath(`/demo/admin/pedidos/${order.id}`);
    revalidatePath(`/demo/pedidos/${order.id}`);
}

export async function rejectDemoOrderCancellationRequestAction(
    input: DecideDemoOrderCancellationInput,
): Promise<void> {
    const order = await rejectDemoOrderCancellationRequest(input);

    revalidatePath("/demo/admin/pedidos");
    revalidatePath(`/demo/admin/pedidos/${order.id}`);
    revalidatePath(`/demo/pedidos/${order.id}`);
}
