import "server-only";

import { auth } from "@/auth";
import type { ContextType } from "@/generated/prisma/client";
import { buildCustomerContextWhere, getCustomerContext } from "@/lib/auth/customer-context";
import { storeCustomerAuth } from "@/store-customer-auth";

export async function getCurrentCustomer(
    type: ContextType,
    expected?: { contextId: string; userId: string },
) {
    const context = await getCustomerContext(type, expected?.contextId);
    if (!context) return null;

    const session = await (type === "STORE" ? storeCustomerAuth() : auth());
    const user = session?.user;
    if (
        !user ||
        user.role !== "CUSTOMER" ||
        user.contextId !== context.contextId ||
        (expected && user.id !== expected.userId)
    ) {
        return null;
    }

    return { user, context };
}

export async function getCustomerWhere(
    type: ContextType,
    expected: { contextId: string; userId: string },
) {
    const customer = await getCurrentCustomer(type, expected);
    if (!customer) return null;

    return {
        id: customer.user.id,
        contextId: customer.context.contextId,
        role: "CUSTOMER" as const,
        context: buildCustomerContextWhere(customer.context),
    };
}
