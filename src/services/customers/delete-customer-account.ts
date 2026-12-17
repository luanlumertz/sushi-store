import "server-only";

import type { ContextType } from "@/generated/prisma/client";
import { getCustomerWhere } from "@/lib/auth/customer-session";
import { runSerializableTransaction } from "@/lib/prisma-transaction";
import { deleteAccountKeepingOrders } from "@/services/auth/delete-account";

export async function deleteCustomerAccount(type: ContextType, contextId: string, userId: string) {
    const where = await getCustomerWhere(type, { contextId, userId });
    if (!where) return null;

    return runSerializableTransaction(async (tx) => {
        const customer = await tx.user.findUnique({
            where,
            select: { id: true, contextId: true, email: true },
        });
        if (!customer) return null;

        await deleteAccountKeepingOrders(tx, customer);
        await tx.emailChallenge.deleteMany({
            where: { contextId, email: customer.email, purpose: "CUSTOMER_REGISTRATION" },
        });
        return { email: customer.email };
    });
}
