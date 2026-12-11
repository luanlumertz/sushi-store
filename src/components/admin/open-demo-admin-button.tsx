"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { startDemoSession } from "@/app/actions/demo/session";
import { Button } from "@/components/ui/button";

export function OpenDemoAdminButton() {
    const router = useRouter();
    const [error, setError] = useState(false);
    const [isPending, startTransition] = useTransition();

    function openDemo() {
        setError(false);
        startTransition(async () => {
            try {
                const result = await startDemoSession();
                if (result.ok) {
                    router.push("/demo/admin");
                    return;
                }
            } catch {
                // Uma falha na conexão tem o mesmo tratamento da sessão indisponível.
            }
            setError(true);
        });
    }

    return (
        <>
            <Button type="button" className="w-full" disabled={isPending} onClick={openDemo}>
                {isPending ? "Abrindo demonstração..." : "Abrir Demo Admin"}
            </Button>
            {error && (
                <p role="alert" className="text-sm text-destructive">
                    Não foi possível abrir a demonstração. Tente novamente.
                </p>
            )}
        </>
    );
}
