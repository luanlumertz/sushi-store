"use client";

import { useEffect } from "react";
import { useActiveDemoContext } from "@/components/providers/context-store-registry-provider";

export function DemoContextBinding({ contextId }: { contextId: string }) {
    const { setContextId } = useActiveDemoContext();

    useEffect(() => {
        setContextId(contextId);
        return () => setContextId((current) => (current === contextId ? null : current));
    }, [contextId, setContextId]);

    return null;
}
