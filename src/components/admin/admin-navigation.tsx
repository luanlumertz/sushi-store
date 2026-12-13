"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";

const sections = [
    ["", "Visão geral"],
    ["/pedidos", "Pedidos"],
    ["/produtos", "Produtos"],
    ["/cancelamentos", "Cancelamentos"],
    ["/configuracoes", "Restaurante"],
] as const;

export function AdminNavigation({ basePath }: { basePath: "/admin" | "/demo/admin" }) {
    const pathname = usePathname();

    return (
        <nav
            aria-label="Navegação administrativa"
            className="admin-sticky-panel flex flex-wrap gap-2 bg-header px-5 py-4 lg:mt-4 lg:flex-col lg:flex-nowrap lg:p-6"
        >
            {sections.map(([suffix, label]) => {
                const href = basePath + suffix;
                const active =
                    pathname === href || (suffix !== "" && pathname.startsWith(href + "/"));

                return (
                    <Link
                        key={href}
                        href={href}
                        aria-current={
                            active ? (pathname === href ? "page" : "location") : undefined
                        }
                        className={cn(
                            buttonVariants({ variant: active ? "default" : "outline" }),
                            "h-10 px-3 lg:h-11",
                        )}
                    >
                        {label}
                    </Link>
                );
            })}
        </nav>
    );
}
