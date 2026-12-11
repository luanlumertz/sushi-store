import type { ReactNode } from "react";
import { AdminNavigation } from "@/components/admin/admin-navigation";

export function AdminLayout({
    mode,
    controls,
    children,
}: {
    mode: "STORE" | "DEMO";
    controls?: ReactNode;
    children: ReactNode;
}) {
    const isDemo = mode === "DEMO";

    return (
        <div className="mx-auto grid w-full max-w-[1200px] flex-1 items-start lg:grid-cols-[200px_minmax(0,1fr)]">
            <AdminNavigation basePath={isDemo ? "/demo/admin" : "/admin"} />
            <div className="min-w-0">
                {controls && <div className="px-5 pt-5 sm:px-8 sm:pt-8">{controls}</div>}
                {children}
                <footer className="px-5 pb-8 text-xs text-muted-foreground sm:px-8">
                    {isDemo
                        ? "Demonstração isolada · Alterações restritas a esta sessão"
                        : "Loja · Alterações restritas à equipe autorizada"}
                </footer>
            </div>
        </div>
    );
}
