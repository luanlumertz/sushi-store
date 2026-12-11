"use client";

import { createContextStoreRegistry } from "@/stores/context-store-registry";
import {
    createContext,
    useContext,
    useMemo,
    useState,
    type Dispatch,
    type ReactNode,
    type SetStateAction,
} from "react";

type Registry = ReturnType<typeof createContextStoreRegistry>;

type Props = {
    children: ReactNode;
};

type ActiveDemo = { contextId: string; customerName: string | null };

type RegistryContext = {
    registry: Registry;
    activeDemo: ActiveDemo | null;
    setActiveDemo: Dispatch<SetStateAction<ActiveDemo | null>>;
};

const context = createContext<RegistryContext | null>(null);

export function ContextStoreRegistryProvider({ children }: Props) {
    const [registry] = useState(createContextStoreRegistry);
    const [activeDemo, setActiveDemo] = useState<ActiveDemo | null>(null);
    const value = useMemo(() => ({ registry, activeDemo, setActiveDemo }), [registry, activeDemo]);

    return <context.Provider value={value}>{children}</context.Provider>;
}

function useRegistryContext() {
    const value = useContext(context);

    if (value === null) {
        throw new Error(
            "useContextStoreRegistry deve ser usado dentro de ContextStoreRegistryProvider.",
        );
    }

    return value;
}

export function useContextStoreRegistry(): Registry {
    return useRegistryContext().registry;
}

export function useActiveDemoContext() {
    const { activeDemo, setActiveDemo } = useRegistryContext();
    return { activeDemo, setActiveDemo };
}
