"use server";

import { getCurrentDemoSession, setDemoSessionCookie } from "@/lib/auth/demo-session-cookie";
import { clearGuestSessionCookie } from "@/lib/auth/guest-session-cookie";
import { createDemoSession, resetDemoSession } from "@/services/demo/demo-session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const DEMO_SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 horas

export async function startDemoSession(): Promise<{ ok: boolean }> {
    try {
        const currentDemoSession = await getCurrentDemoSession();

        if (!currentDemoSession) {
            const expiresAt = new Date(Date.now() + DEMO_SESSION_DURATION_MS);

            const createdDemoSession = await createDemoSession(expiresAt);

            await setDemoSessionCookie(createdDemoSession.token, createdDemoSession.expiresAt);
        }
        return { ok: true };
    } catch {
        return { ok: false };
    }
}

export async function restoreDemoSession(): Promise<void> {
    const session = await getCurrentDemoSession();

    if (!session) {
        redirect("/");
    }

    await resetDemoSession(session.id, session.contextId);

    await clearGuestSessionCookie(session.contextId);

    revalidatePath("/demo", "layout");
}
