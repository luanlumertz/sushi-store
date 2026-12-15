"use client";

import { useId, useState, useSyncExternalStore, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";

function subscribeToStorage(onChange: () => void) {
    window.addEventListener("storage", onChange);
    return () => window.removeEventListener("storage", onChange);
}

const getServerCollapsed = () => false;

export function ActiveOrdersDisclosure({
    storageKey,
    heading,
    children,
}: {
    storageKey: string;
    heading: ReactNode;
    children: ReactNode;
}) {
    const contentId = useId();
    const [collapsedOverride, setCollapsedOverride] = useState<boolean | null>(null);
    const storedCollapsed = useSyncExternalStore(
        subscribeToStorage,
        () => {
            try {
                return sessionStorage.getItem(storageKey) === "true";
            } catch {
                return false;
            }
        },
        getServerCollapsed,
    );
    const collapsed = collapsedOverride ?? storedCollapsed;

    function toggleOrders() {
        const nextCollapsed = !collapsed;
        setCollapsedOverride(nextCollapsed);
        try {
            if (nextCollapsed) sessionStorage.setItem(storageKey, "true");
            else sessionStorage.removeItem(storageKey);
        } catch {
            // A seção ainda pode ser recolhida na página se o armazenamento estiver indisponível.
        }
    }

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
                {heading}
                <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={collapsed ? "Expandir pedidos ativos" : "Recolher pedidos ativos"}
                    aria-expanded={!collapsed}
                    aria-controls={contentId}
                    onClick={toggleOrders}
                >
                    <ChevronDown aria-hidden="true" className={cn(!collapsed && "rotate-180")} />
                </Button>
            </div>
            <div id={contentId} hidden={collapsed} className="space-y-4">
                {children}
            </div>
        </div>
    );
}
