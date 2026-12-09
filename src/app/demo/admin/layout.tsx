import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentDemoSession } from "@/lib/demo-session-cookie";
import { DemoSimulationModeControl } from "@/components/demo/admin/simulation-mode-control";
import Link from "next/link";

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
                <nav
                    aria-label="Administração da Demo"
                    className="mb-4 flex flex-wrap gap-4 text-sm"
                >
                    <Link href="/demo/admin" className="underline">
                        Dashboard
                    </Link>
                    <Link href="/demo/admin/pedidos" className="underline">
                        Pedidos
                    </Link>
                    <Link href="/demo/admin/produtos" className="underline">
                        Produtos
                    </Link>
                    <Link href="/demo/admin/configuracoes" className="underline">
                        Configurações
                    </Link>
                    <Link href="/demo/admin/cancelamentos" className="underline">
                        Cancelamentos
                    </Link>
                    <Link href="/demo" className="underline">
                        Ver Demo
                    </Link>
                </nav>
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
