"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { InfoIcon } from "lucide-react";
import { Popover } from "radix-ui";
import { toast } from "sonner";
import type { DemoSimulationMode } from "@/generated/prisma/client";
import { updateDemoSimulationModeAction } from "@/app/actions/demo/simulation";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";

type Props = {
    contextId: string;
    simulationMode: DemoSimulationMode;
};

function SimulationModeInfo() {
    const [visibility, setVisibility] = useState<"preview" | "pinned" | null>(null);
    const closeTimer = useRef<number | undefined>(undefined);

    useEffect(() => () => window.clearTimeout(closeTimer.current), []);

    function showPreview() {
        window.clearTimeout(closeTimer.current);
        setVisibility((current) => current ?? "preview");
    }

    function hidePreview() {
        window.clearTimeout(closeTimer.current);
        closeTimer.current = window.setTimeout(() => {
            setVisibility((current) => (current === "preview" ? null : current));
        }, 160);
    }

    return (
        <Popover.Root
            open={visibility !== null}
            onOpenChange={(open) => {
                if (!open) setVisibility(null);
            }}
        >
            <Popover.Trigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground"
                    aria-label="Entenda os modos de simulação"
                    onPointerEnter={(event) => {
                        if (event.pointerType === "mouse") showPreview();
                    }}
                    onPointerLeave={(event) => {
                        if (event.pointerType === "mouse") hidePreview();
                    }}
                    onFocus={showPreview}
                    onBlur={hidePreview}
                    onClick={(event) => {
                        event.preventDefault();
                        window.clearTimeout(closeTimer.current);
                        setVisibility((current) => (current === "pinned" ? null : "pinned"));
                    }}
                >
                    <InfoIcon aria-hidden="true" />
                </Button>
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Content
                    align="start"
                    sideOffset={6}
                    collisionPadding={12}
                    aria-label="Modos de simulação"
                    className="z-50 w-80 max-w-[calc(100vw-1.5rem)] rounded-xl border bg-popover p-4 text-sm text-popover-foreground shadow-lg"
                    onOpenAutoFocus={(event) => event.preventDefault()}
                    onCloseAutoFocus={(event) => event.preventDefault()}
                    onPointerEnter={(event) => {
                        if (event.pointerType === "mouse") window.clearTimeout(closeTimer.current);
                    }}
                    onPointerLeave={(event) => {
                        if (event.pointerType === "mouse") hidePreview();
                    }}
                >
                    <dl className="space-y-3">
                        <div>
                            <dt className="font-semibold">Manual</dt>
                            <dd className="text-muted-foreground">
                                Você avança as etapas dos pedidos pelo painel.
                            </dd>
                        </div>
                        <div>
                            <dt className="font-semibold">Automática</dt>
                            <dd className="text-muted-foreground">
                                Os pedidos pagos avançam sozinhos após uma espera em cada etapa,
                                enquanto uma aba da Demo estiver visível.
                            </dd>
                        </div>
                    </dl>
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}

export function DemoSimulationModeControl({ contextId, simulationMode }: Props) {
    const router = useRouter();
    const submitting = useRef(false);
    const [isPending, startTransition] = useTransition();

    const isAutomatic = simulationMode === "AUTOMATIC";

    function handleChange() {
        if (submitting.current) {
            return;
        }

        submitting.current = true;

        startTransition(async () => {
            try {
                const result = await updateDemoSimulationModeAction({
                    contextId,
                    expectedMode: simulationMode,
                    simulationMode: isAutomatic ? "MANUAL" : "AUTOMATIC",
                });

                toast.success(
                    result.simulationMode === "AUTOMATIC"
                        ? "Simulação automática ativada."
                        : "Simulação pausada. Controle manual ativado.",
                );
            } catch {
                toast.error(
                    "Não foi possível alterar o modo. Confira os dados atualizados antes de tentar novamente.",
                );

                router.refresh();
            } finally {
                submitting.current = false;
            }
        });
    }

    return (
        <section
            aria-label="Controle da simulação"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4"
        >
            <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1">
                    <h2 className="text-sm font-semibold">Modo da simulação</h2>
                    <SimulationModeInfo />
                </div>
                <StatusBadge
                    variant={isAutomatic ? "success" : "info"}
                    className="px-3 py-1.5 text-xs"
                >
                    {isAutomatic ? "Automática" : "Manual"}
                </StatusBadge>
            </div>

            <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto"
                disabled={isPending}
                onClick={handleChange}
            >
                {isPending
                    ? "Alterando..."
                    : isAutomatic
                      ? "Pausar e controlar manualmente"
                      : "Ativar simulação automática"}
            </Button>
        </section>
    );
}
