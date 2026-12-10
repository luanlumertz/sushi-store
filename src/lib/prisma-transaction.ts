import "server-only";

import { Prisma } from "@/generated/prisma/client";

const MAX_TRANSACTION_ATTEMPTS = 3;

export async function runSerializableTransaction<T>(
    operation: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
    const { prisma } = await import("@/lib/prisma");

    for (let attempt = 1; ; attempt++) {
        try {
            return await prisma.$transaction(operation, {
                isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
            });
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === "P2034" &&
                attempt < MAX_TRANSACTION_ATTEMPTS
            ) {
                continue;
            }
            throw error;
        }
    }
}
