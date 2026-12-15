import "server-only";

import { STORE_CONTEXT_ID } from "@/data/store-context";
import { authenticateStoreUser } from "@/services/auth/store-user";

export function authenticateStoreAdmin(data: unknown) {
    return authenticateStoreUser("ADMIN", data);
}

export async function getStoreAdminById(id: string) {
    const { prisma } = await import("@/lib/prisma");
    return prisma.user.findUnique({
        where: {
            id_contextId: { id, contextId: STORE_CONTEXT_ID },
            role: "ADMIN",
            context: { type: "STORE" },
        },
        select: { id: true, name: true, email: true },
    });
}
