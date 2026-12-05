"use server";

import type { RegisterInput } from "@/schemas/auth";
import { registerDemoCustomer } from "@/services/user";

export async function registerDemoCustomerAction(
    expectedContextId: string,
    data: RegisterInput,
): Promise<{ id: string }> {
    return registerDemoCustomer(expectedContextId, data);
}
