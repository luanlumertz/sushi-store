import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { DemoSimulationRunner } from "@/components/demo/session/demo-simulation-runner";
import { DemoCartPaymentSync } from "@/components/demo/orders/cart-payment-sync";
import { DemoSessionExpiry } from "@/components/demo/session/demo-session-expiry";
import { DemoContextBinding } from "@/components/demo/session/demo-context-binding";

type Props = {
    children: ReactNode;
};

export default async function DemoLayout({ children }: Props) {
    const session = await getCurrentDemoSession();

    if (!session) {
        redirect("/");
    }

    return (
        <>
            <DemoContextBinding contextId={session.contextId} />
            <DemoSessionExpiry expiresAt={session.expiresAt.toISOString()} />
            <DemoCartPaymentSync
                key={`cart-payment:${session.contextId}`}
                contextId={session.contextId}
            />
            <DemoSimulationRunner
                key={`simulation:${session.contextId}`}
                contextId={session.contextId}
                enabled={session.simulationMode === "AUTOMATIC"}
            />

            {children}
        </>
    );
}
