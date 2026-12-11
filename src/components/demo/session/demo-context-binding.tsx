"use client";

import { useEffect } from "react";
import { useActiveDemoContext } from "@/components/providers/context-store-registry-provider";

export function DemoContextBinding({
    contextId,
    customerName,
}: {
    contextId: string;
    customerName: string | null;
}) {
    const { setActiveDemo } = useActiveDemoContext();

    useEffect(() => {
        const binding = { contextId, customerName };
        setActiveDemo(binding);
        return () => setActiveDemo((current) => (current === binding ? null : current));
    }, [contextId, customerName, setActiveDemo]);

    return null;
}
