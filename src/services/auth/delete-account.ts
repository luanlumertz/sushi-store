import "server-only";

import type { Prisma, User } from "@/generated/prisma/client";

export async function deleteAccountKeepingOrders(
    tx: Prisma.TransactionClient,
    { id, contextId }: Pick<User, "id" | "contextId">,
) {
    await tx.order.updateMany({
        where: { contextId, userId: id },
        data: { userId: null },
    });
    await tx.user.delete({ where: { id_contextId: { id, contextId } } });
}
