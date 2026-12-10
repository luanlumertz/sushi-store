import "server-only";

import z from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { auth } from "@/auth";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { getCurrentDemoGuestSession } from "@/lib/auth/guest-session-cookie";

export type DemoOrderAccess = {
    contextId: string;
    demoSessionId: string;
    userId: string | null;
    guestSessionId: string | null;
};

export async function getDemoOrderAccess(
    expectedContextId: string,
): Promise<DemoOrderAccess | null> {
    const parsedContextId = z.uuid().safeParse(expectedContextId);

    if (!parsedContextId.success) {
        return null;
    }

    const contextId = parsedContextId.data;
    const demoSession = await getCurrentDemoSession();

    if (!demoSession || demoSession.contextId !== contextId) {
        return null;
    }

    const [customerSession, guestSession] = await Promise.all([
        auth(),
        getCurrentDemoGuestSession(contextId),
    ]);

    const userId =
        customerSession?.user.contextId === contextId && customerSession.user.role === "CUSTOMER"
            ? customerSession.user.id
            : null;

    if (!userId && !guestSession) {
        return null;
    }

    return {
        contextId,
        demoSessionId: demoSession.id,
        userId,
        guestSessionId: guestSession?.id ?? null,
    };
}

export function buildDemoOrderAccessWhere(
    access: DemoOrderAccess,
    now = new Date(),
): Prisma.OrderWhereInput {
    const permissions: Prisma.OrderWhereInput[] = [];

    if (access.userId) {
        permissions.push({
            userId: access.userId,
            user: {
                is: {
                    role: "CUSTOMER",
                },
            },
        });
    }

    if (access.guestSessionId) {
        permissions.push({
            userId: null,
            guestSessionId: access.guestSessionId,
            guestSession: {
                is: {
                    expiresAt: { gt: now },
                },
            },
        });
    }

    return {
        contextId: access.contextId,
        context: {
            type: "DEMO",
            demoSession: {
                is: {
                    id: access.demoSessionId,
                    expiresAt: { gt: now },
                },
            },
        },
        OR: permissions,
    };
}
