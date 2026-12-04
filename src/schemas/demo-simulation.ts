import { z } from "zod";
import { DemoSimulationMode } from "@/generated/prisma/enums";

export const updateDemoSimulationModeInputSchema = z.object({
    contextId: z.uuid({ error: "Contexto inválido." }),

    expectedMode: z.enum(DemoSimulationMode, { error: "Modo atual inválido." }),

    simulationMode: z.enum(DemoSimulationMode, { error: "Modo de simulação inválido." }),
});

export type UpdateDemoSimulationModeInput = z.infer<typeof updateDemoSimulationModeInputSchema>;
