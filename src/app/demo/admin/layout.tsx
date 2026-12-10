import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { DemoSimulationModeControl } from "@/components/demo/admin/simulation-mode-control";

type Props = {
    children: ReactNode;
};

export default async function DemoAdminLayout({ children }: Props) {
    const session = await getCurrentDemoSession();

    if (!session) {
        redirect("/");
    }

    return (
        <>
            <section
                aria-label="Controle da simulação"
                className="w-full max-w-4xl mx-auto px-4 pt-6"
            >
                <DemoSimulationModeControl
                    key={`${session.contextId}:${session.simulationMode}`}
                    contextId={session.contextId}
                    simulationMode={session.simulationMode}
                />
            </section>

            {children}
        </>
    );
}
