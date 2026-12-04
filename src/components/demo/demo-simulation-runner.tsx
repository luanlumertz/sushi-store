"use client";

import { useEffect, useRef, useState } from "react";
import { processDemoOrderAdvancesAction } from "@/app/actions/demo-simulation";

type Props = {
    contextId: string;
    enabled: boolean;
};

export function DemoSimulationRunner({ contextId, enabled }: Props) {
    const running = useRef(false);
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        if (!enabled) {
            return;
        }

        let active = true;

        async function process() {
            if (!active || running.current || document.visibilityState !== "visible") {
                return;
            }

            running.current = true;

            try {
                await processDemoOrderAdvancesAction(contextId);

                if (active) {
                    setHasError(false);
                }
            } catch {
                if (active) {
                    setHasError(true);
                }
            } finally {
                running.current = false;
            }
        }

        void process();

        const interval = window.setInterval(() => {
            void process();
        }, 10_000);

        return () => {
            active = false;
            window.clearInterval(interval);
        };
    }, [contextId, enabled]);

    if (!enabled || !hasError) {
        return null;
    }

    return (
        <p role="status" className="text-sm text-muted-foreground">
            Não foi possível atualizar a simulação agora. Uma nova tentativa será feita
            automaticamente.
        </p>
    );
}
