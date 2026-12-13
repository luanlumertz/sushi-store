"use client";

import { useEffect } from "react";
import { useActiveDemoContext } from "@/components/providers/context-store-registry-provider";

export function DemoContextBinding({ contextId }: { contextId: string }) {
    const { setActiveDemo } = useActiveDemoContext();

    useEffect(() => {
        const binding = { contextId };
        setActiveDemo(binding);
        return () => setActiveDemo((current) => (current === binding ? null : current));
    }, [contextId, setActiveDemo]);

    return null;
}
