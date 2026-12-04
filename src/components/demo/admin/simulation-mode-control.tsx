"use client";

import { useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { DemoSimulationMode } from "@/generated/prisma/client";
import { updateDemoSimulationModeAction } from "@/app/actions/demo-simulation";
import { Button } from "@/components/ui/button";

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
        <div className="space-y-2">
            <p className="text-sm">Simulação: {isAutomatic ? "Automática" : "Manual"}</p>

            <Button type="button" variant="outline" disabled={isPending} onClick={handleChange}>
                {isPending
                    ? "Alterando..."
                    : isAutomatic
                      ? "Pausar e controlar manualmente"
                      : "Ativar simulação automática"}
            </Button>
        </div>
    );
}
