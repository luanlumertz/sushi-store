"use client";

import dynamic from "next/dynamic";
import { Logo } from "@/components/layout/logo";
import type { ReactNode } from "react";

// Esses controles usam o estado do navegador e são carregados apenas no cliente.
const ThemeToggle = dynamic(
    () => import("@/components/layout/theme-toggle").then((mod) => mod.ThemeToggle),
    {
        ssr: false,
    },
);

const CartSidebar = dynamic(
    () => import("@/components/cart/sidebar").then((mod) => mod.CartSidebar),
    {
        ssr: false,
    },
);

type Props = {
    cartAction?: ReactNode;
};

export const Header = ({ cartAction }: Props) => {
    return (
        <header className="flex justify-between items-center p-4">
            <div className="flex items-center gap-3">
                <Logo />
            </div>
            <div className="flex items-center gap-3">
                <ThemeToggle />
                <CartSidebar cartAction={cartAction} />
            </div>
        </header>
    );
};
