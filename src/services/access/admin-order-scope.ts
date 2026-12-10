import "server-only";

import type { Prisma, DemoSimulationMode } from "@/generated/prisma/client";
import { STORE_CONTEXT_ID } from "@/data/store-context";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { getCurrentStoreAdmin } from "@/lib/auth/store-admin-session";

export type AdminOrderScope =
    | { type: "STORE"; contextId: string; adminId: string }
    | { type: "DEMO"; contextId: string; sessionId: string; simulationMode: DemoSimulationMode };

export async function getDemoAdminOrderScope() {
    const session = await getCurrentDemoSession();
    return session
        ? {
              type: "DEMO" as const,
              contextId: session.contextId,
              sessionId: session.id,
              simulationMode: session.simulationMode,
          }
        : null;
}

export async function getStoreAdminOrderScope(): Promise<AdminOrderScope | null> {
    const admin = await getCurrentStoreAdmin();
    return admin ? { type: "STORE", contextId: STORE_CONTEXT_ID, adminId: admin.id } : null;
}

export function buildAdminOrderWhere(
    scope: AdminOrderScope,
    manualOnly = false,
): Prisma.OrderWhereInput {
    return {
        contextId: scope.contextId,
        context:
            scope.type === "STORE"
                ? { type: "STORE", users: { some: { id: scope.adminId, role: "ADMIN" } } }
                : {
                      type: "DEMO",
                      demoSession: {
                          is: {
                              id: scope.sessionId,
                              expiresAt: { gt: new Date() },
                              ...(manualOnly ? { simulationMode: "MANUAL" as const } : {}),
                          },
                      },
                  },
    };
}
