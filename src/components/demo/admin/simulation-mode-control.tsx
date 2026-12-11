"use client";

import { useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { DemoSimulationMode } from "@/generated/prisma/client";
import { updateDemoSimulationModeAction } from "@/app/actions/demo/simulation";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";

type Props = {
    contextId: string;
    simulationMode: DemoSimulationMode;
};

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
                <h2 className="text-sm font-semibold">Modo da simulação</h2>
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
