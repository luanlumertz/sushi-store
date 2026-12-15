"use server";

import { revalidatePath } from "next/cache";
import type { ContextType } from "@/generated/prisma/client";
import type { CustomerAddressMutation } from "@/schemas/customer-address";
import { changeCustomerAddresses } from "@/services/customers/customer-address";

export async function changeCustomerAddressAction(
    type: ContextType,
    contextId: string,
    userId: string,
    mutation: CustomerAddressMutation,
) {
    const result = await changeCustomerAddresses(type, { contextId, userId }, mutation);
    if (result.ok) revalidatePath(type === "STORE" ? "/conta" : "/demo/conta");
    return result;
}
