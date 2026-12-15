import "server-only";

import { STORE_CONTEXT_ID } from "@/data/store-context";
import type { ContextType, Prisma } from "@/generated/prisma/client";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";

type CustomerContext =
    | { type: "STORE"; contextId: string }
    | { type: "DEMO"; contextId: string; demoSessionId: string };

export async function getCustomerContext(
    type: ContextType,
    expectedContextId?: string,
): Promise<CustomerContext | null> {
    if (type === "STORE") {
        if (expectedContextId !== undefined && expectedContextId !== STORE_CONTEXT_ID) return null;
        return { type, contextId: STORE_CONTEXT_ID };
    }

    if (type !== "DEMO") return null;
    const demo = await getCurrentDemoSession();
    if (!demo || (expectedContextId !== undefined && demo.contextId !== expectedContextId)) {
        return null;
    }

    return { type, contextId: demo.contextId, demoSessionId: demo.id };
}

export function buildCustomerContextWhere(context: CustomerContext): Prisma.DataContextWhereInput {
    if (context.type === "STORE") return { type: "STORE" };

    return {
        type: "DEMO",
        demoSession: { is: { id: context.demoSessionId, expiresAt: { gt: new Date() } } },
    };
}
