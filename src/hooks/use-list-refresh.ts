"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";

type Options<State extends { contextId: string }> = {
    initialState: State;
    endpoint: string;
    parse: (value: unknown) => State;
    getSignature: (state: State | null) => string;
    errorMessage: string;
};

export function useListRefresh<State extends { contextId: string }>({
    initialState,
    endpoint,
    parse,
    getSignature,
    errorMessage,
}: Options<State>) {
    const router = useRouter();
    const lastRefresh = useRef<string | null>(null);
    const initialSignature = getSignature(initialState);
    const { data, error } = useSWR<State | null, Error>(
        [endpoint, initialState.contextId],
        async ([url]: [string, string]) => {
            const response = await fetch(url, { cache: "no-store", credentials: "same-origin" });
            if ([401, 403, 404].includes(response.status)) return null;
            if (!response.ok) throw new Error(errorMessage);
            return parse(await response.json());
        },
        {
            fallbackData: initialState,
            refreshInterval: (state) => (state === null ? 0 : 15_000),
            errorRetryCount: 3,
        },
    );

    useEffect(() => {
        if (data === undefined) return;
        const signature = getSignature(data);
        if (signature === initialSignature || signature === lastRefresh.current) return;
        lastRefresh.current = signature;
        router.refresh();
    }, [data, initialSignature, router, getSignature]);

    return error;
}
