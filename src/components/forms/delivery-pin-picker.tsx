"use client";

import { useCallback, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { checkDeliveryPinAction, getDeliveryMapCenterAction } from "@/app/actions/delivery-pin";
import type { ContextType } from "@/generated/prisma/client";
import type { DeliveryPinAddressDraft } from "@/schemas/address";
import type { Coordinates } from "@/schemas/location";

const DeliveryPinMap = dynamic(() => import("@/components/forms/delivery-pin-map"), {
    ssr: false,
    loading: () => (
        <p role="status" className="grid h-64 place-items-center rounded-lg bg-muted text-sm">
            Carregando mapa…
        </p>
    ),
});

type Props = {
    type: ContextType;
    contextId: string;
    point: Coordinates | null;
    getDraft: () => DeliveryPinAddressDraft;
    onConfirm: (point: Coordinates, suggestion: DeliveryPinAddressDraft) => void;
    onOpenChange: (open: boolean) => void;
};

type PinCheck = Extract<Awaited<ReturnType<typeof checkDeliveryPinAction>>, { ok: true }>;
type VerifiedPoint = { result: PinCheck; draft: string };

export function DeliveryPinPicker({
    type,
    contextId,
    point,
    getDraft,
    onConfirm,
    onOpenChange,
}: Props) {
    const [view, setView] = useState<{ center: Coordinates; zoom: number } | null>(null);
    const [candidate, setCandidate] = useState<Coordinates | null>(null);
    const [check, setCheck] = useState<VerifiedPoint | null>(null);
    const [error, setError] = useState<string>();
    const [isPending, startTransition] = useTransition();

    const selectPoint = useCallback((next: Coordinates | null) => {
        setCandidate(next);
        setCheck(null);
        setError(undefined);
    }, []);

    function openMap() {
        selectPoint(point);
        if (point) {
            setView({ center: point, zoom: 17 });
            onOpenChange(true);
            return;
        }
        startTransition(async () => {
            try {
                const result = await getDeliveryMapCenterAction(type, contextId, getDraft());
                if (!result.ok) setError(result.message);
                else {
                    setView({ center: result.center, zoom: result.zoom });
                    onOpenChange(true);
                }
            } catch {
                setError("Não foi possível abrir o mapa. Tente novamente.");
            }
        });
    }

    function closeMap() {
        setView(null);
        onOpenChange(false);
        setError(undefined);
    }

    function verifyPoint() {
        if (!candidate) return;
        const draft = getDraft();
        setError(undefined);
        startTransition(async () => {
            try {
                const result = await checkDeliveryPinAction(type, contextId, candidate, draft);
                if (result.ok) setCheck({ result, draft: JSON.stringify(draft) });
                else setError(result.message);
            } catch {
                setError("Não foi possível conferir o ponto. Tente novamente.");
            }
        });
    }

    return (
        <section className="min-w-0 space-y-3 rounded-lg border p-3">
            <p className="text-sm font-medium">
                {point ? "Ponto de entrega confirmado" : "Localização da entrega"}
            </p>
            {!view ? (
                <Button type="button" variant="outline" disabled={isPending} onClick={openMap}>
                    <MapPin aria-hidden="true" />
                    {isPending
                        ? "Abrindo mapa..."
                        : point
                          ? "Alterar ponto no mapa"
                          : "Marcar no mapa"}
                </Button>
            ) : (
                <>
                    <p className="text-sm text-muted-foreground">
                        Marque a entrada pela rua. Você pode tocar no mapa, mover o pino ou usar o
                        centro.
                    </p>
                    <DeliveryPinMap
                        {...view}
                        point={candidate}
                        disabled={isPending}
                        onSelect={selectPoint}
                    />
                    {check && (
                        <div
                            className="space-y-2 rounded-lg bg-muted p-3 text-sm wrap-break-word"
                            role="status"
                        >
                            <p>
                                {check.result.suggestion.street} · {check.result.suggestion.city}/
                                {check.result.suggestion.state?.toUpperCase()}
                            </p>
                            {check.result.warnings.map((warning) => (
                                <p key={warning} className="text-muted-foreground">
                                    {warning}
                                </p>
                            ))}
                        </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                        {check && candidate ? (
                            <Button
                                type="button"
                                onClick={() => {
                                    if (check.draft !== JSON.stringify(getDraft())) {
                                        setCheck(null);
                                        setError("O endereço mudou. Confira o ponto novamente.");
                                        return;
                                    }
                                    onConfirm(candidate, check.result.suggestion);
                                    closeMap();
                                }}
                            >
                                Usar este ponto
                            </Button>
                        ) : (
                            <Button
                                type="button"
                                disabled={!candidate || isPending}
                                onClick={verifyPoint}
                            >
                                {isPending ? "Conferindo ponto..." : "Conferir ponto"}
                            </Button>
                        )}
                        <Button
                            type="button"
                            variant="outline"
                            disabled={isPending}
                            onClick={closeMap}
                        >
                            Fechar mapa
                        </Button>
                    </div>
                </>
            )}
            <FieldError>{error}</FieldError>
        </section>
    );
}
