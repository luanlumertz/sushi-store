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
    headingId,
    title,
    children,
}: {
    storageKey: string;
    headingId: string;
    title: string;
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
    const animate = collapsedOverride !== null;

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
        <div>
            <h2>
                <Button
                    type="button"
                    variant="ghost"
                    className={cn(
                        "h-auto min-h-11 w-full cursor-pointer justify-between gap-3 px-3 py-2 text-left whitespace-normal motion-reduce:transition-none",
                        collapsed
                            ? "border-border bg-muted/40"
                            : "aria-expanded:bg-transparent aria-expanded:hover:bg-muted/50",
                    )}
                    aria-label={collapsed ? "Expandir pedidos ativos" : "Recolher pedidos ativos"}
                    aria-expanded={!collapsed}
                    aria-controls={contentId}
                    onClick={toggleOrders}
                >
                    <span id={headingId} className="text-xl font-semibold">
                        {title}
                    </span>
                    <span
                        aria-hidden="true"
                        className="flex shrink-0 items-center gap-2 text-muted-foreground"
                    >
                        {collapsed && <span className="text-xs">Expandir</span>}
                        <ChevronDown
                            className={cn(
                                animate &&
                                    "motion-safe:transition-transform motion-safe:duration-200",
                                !collapsed && "rotate-180",
                            )}
                        />
                    </span>
                </Button>
            </h2>
            <div
                id={contentId}
                inert={collapsed}
                aria-hidden={collapsed || undefined}
                className={cn(
                    "-mx-1 grid",
                    animate &&
                        "motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-200 motion-safe:ease-out",
                    collapsed ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100",
                )}
            >
                <div className="min-h-0 overflow-hidden">
                    <div className="space-y-4 px-1 pt-3 pb-1">{children}</div>
                </div>
            </div>
        </div>
    );
}
