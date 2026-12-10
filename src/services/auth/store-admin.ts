import "server-only";

import { STORE_CONTEXT_ID } from "@/data/store-context";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { loginInputSchema } from "@/schemas/auth";

const MAX_FAILED_ATTEMPTS = 5;
const LOGIN_LOCK_MS = 15 * 60 * 1000;

export async function authenticateStoreAdmin(data: unknown) {
    const input = loginInputSchema.safeParse(data);
    if (!input.success) return null;

    const { prisma } = await import("@/lib/prisma");
    const user = await prisma.user.findUnique({
        where: {
            contextId_email: { contextId: STORE_CONTEXT_ID, email: input.data.email },
            role: "ADMIN",
            context: { type: "STORE" },
        },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            passwordHash: true,
            loginLockedUntil: true,
        },
    });

    if (!user || (user.loginLockedUntil && user.loginLockedUntil > new Date())) {
        await hashPassword(input.data.password);
        return null;
    }

    const validPassword = await verifyPassword(input.data.password, user.passwordHash);

    // O lock serializa as tentativas desta conta entre as instâncias da aplicação.
    return prisma.$transaction(async (tx) => {
        const rows = await tx.$queryRaw<{ id: string }[]>`
            SELECT "id" FROM "User"
            WHERE "id" = ${user.id} AND "contextId" = ${STORE_CONTEXT_ID}
            FOR UPDATE
        `;
        if (!rows.length) return null;

        const currentUser = await tx.user.findUnique({
            where: {
                id_contextId: { id: user.id, contextId: STORE_CONTEXT_ID },
                role: "ADMIN",
                passwordHash: user.passwordHash,
                context: { type: "STORE" },
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                failedLoginAttempts: true,
                loginLockedUntil: true,
            },
        });
        const now = new Date();
        if (!currentUser || (currentUser.loginLockedUntil && currentUser.loginLockedUntil > now)) {
            return null;
        }

        if (!validPassword) {
            const failedLoginAttempts = currentUser.loginLockedUntil
                ? 1
                : currentUser.failedLoginAttempts + 1;

            await tx.user.update({
                where: { id: currentUser.id },
                data: {
                    failedLoginAttempts,
                    loginLockedUntil:
                        failedLoginAttempts >= MAX_FAILED_ATTEMPTS
                            ? new Date(now.getTime() + LOGIN_LOCK_MS)
                            : null,
                },
            });
            return null;
        }

        await tx.user.update({
            where: { id: currentUser.id },
            data: { failedLoginAttempts: 0, loginLockedUntil: null },
        });

        return {
            id: currentUser.id,
            name: currentUser.name,
            email: currentUser.email,
            role: currentUser.role,
            contextId: STORE_CONTEXT_ID,
        };
    });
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
