import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { DemoSimulationModeControl } from "@/components/demo/admin/simulation-mode-control";
import { AdminLayout } from "@/components/admin/admin-layout";

type Props = {
    children: ReactNode;
};

export default async function DemoAdminLayout({ children }: Props) {
    const session = await getCurrentDemoSession();

    if (!session) {
        redirect("/");
    }

    return (
        <AdminLayout
            mode="DEMO"
            controls={
                <DemoSimulationModeControl
                    key={`${session.contextId}:${session.simulationMode}`}
                    contextId={session.contextId}
                    simulationMode={session.simulationMode}
                />
            }
        >
            {children}
        </AdminLayout>
    );
}
