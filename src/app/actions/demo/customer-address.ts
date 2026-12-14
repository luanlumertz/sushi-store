"use server";

import { revalidatePath } from "next/cache";
import type { CustomerAddressMutation } from "@/schemas/customer-address";
import { changeDemoCustomerAddresses } from "@/services/customers/customer-address";

export async function changeDemoCustomerAddressAction(
    contextId: string,
    userId: string,
    mutation: CustomerAddressMutation,
) {
    const result = await changeDemoCustomerAddresses({ contextId, userId }, mutation);
    if (result.ok) revalidatePath("/demo/conta");
    return result;
}
