"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function DemoSessionExpiry({ expiresAt }: { expiresAt: string }) {
    const router = useRouter();

    useEffect(() => {
        const expiration = new Date(expiresAt).getTime();
        let refreshed = false;
        function checkExpiration() {
            if (!refreshed && Date.now() >= expiration) {
                refreshed = true;
                router.refresh();
            }
        }

        const timeout = window.setTimeout(checkExpiration, Math.max(0, expiration - Date.now()));
        window.addEventListener("focus", checkExpiration);
        document.addEventListener("visibilitychange", checkExpiration);
        return () => {
            window.clearTimeout(timeout);
            window.removeEventListener("focus", checkExpiration);
            document.removeEventListener("visibilitychange", checkExpiration);
        };
    }, [expiresAt, router]);

    return null;
}
