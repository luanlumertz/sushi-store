import "server-only";

import { Prisma } from "@/generated/prisma/client";

const MAX_TRANSACTION_ATTEMPTS = 3;

type SerializableTransactionOptions = {
    maxWait?: number;
    retryOnStartTimeout?: boolean;
};

export async function runSerializableTransaction<T>(
    operation: (tx: Prisma.TransactionClient) => Promise<T>,
    { maxWait, retryOnStartTimeout = false }: SerializableTransactionOptions = {},
): Promise<T> {
    const { prisma } = await import("@/lib/prisma");

    for (let attempt = 1; ; attempt++) {
        let started = false;
        try {
            return await prisma.$transaction(
                (tx) => {
                    started = true;
                    return operation(tx);
                },
                { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait },
            );
        } catch (error) {
            const retryable =
                error instanceof Prisma.PrismaClientKnownRequestError &&
                (error.code === "P2034" ||
                    (retryOnStartTimeout && !started && error.code === "P2028"));
            if (!retryable || attempt >= MAX_TRANSACTION_ATTEMPTS) throw error;
        }
    }
}
