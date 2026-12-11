import { Logo } from "@/components/layout/logo";
import type { ReactNode } from "react";

type Props = {
    homeHref?: string;
    controls: ReactNode;
    children: ReactNode;
    notice?: ReactNode;
};

export const Header = ({ homeHref = "/", controls, children, notice }: Props) => {
    return (
        <header className="sticky top-0 z-40 bg-header" aria-label="Cabeçalho principal">
            <div className="site-container flex flex-col gap-4 py-5">
                <div className="flex min-h-[46px] flex-wrap items-center gap-2 md:gap-3">
                    <div className="min-w-[110px] flex-1">
                        <Logo href={homeHref} />
                    </div>
                    <div className="flex shrink-0 items-center gap-2 md:gap-3">{controls}</div>
                </div>
                {children}
            </div>
            {notice}
        </header>
    );
};
