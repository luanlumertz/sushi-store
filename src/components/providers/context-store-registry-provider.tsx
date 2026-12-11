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

type RegistryContext = {
    registry: Registry;
    activeDemoContextId: string | null;
    setActiveDemoContextId: Dispatch<SetStateAction<string | null>>;
};

const context = createContext<RegistryContext | null>(null);

export function ContextStoreRegistryProvider({ children }: Props) {
    const [registry] = useState(createContextStoreRegistry);
    const [activeDemoContextId, setActiveDemoContextId] = useState<string | null>(null);
    const value = useMemo(
        () => ({ registry, activeDemoContextId, setActiveDemoContextId }),
        [registry, activeDemoContextId],
    );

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
    const { activeDemoContextId, setActiveDemoContextId } = useRegistryContext();
    return { contextId: activeDemoContextId, setContextId: setActiveDemoContextId };
}
