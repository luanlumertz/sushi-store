import { Logo } from "@/components/layout/logo";
import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

type Props = {
    homeHref?: string;
    management?: boolean;
    controls: ReactNode;
    selectors?: ReactNode;
    children: ReactNode;
    notice?: ReactNode;
};

export const Header = ({
    homeHref = "/",
    management,
    controls,
    selectors,
    children,
    notice,
}: Props) => {
    return (
        <header className="sticky top-0 z-40 bg-header" aria-label="Cabeçalho principal">
            <div className={cn("site-container flex flex-col gap-4 py-5", management && "md:px-6")}>
                <div
                    className={cn(
                        "min-h-[46px] items-center gap-2 md:gap-3",
                        selectors
                            ? "grid grid-cols-[1fr_auto] md:grid-cols-[1fr_auto_auto]"
                            : "flex flex-wrap",
                    )}
                >
                    <div className="min-w-[110px] flex-1">
                        <Logo href={homeHref} management={management} />
                    </div>
                    {selectors && (
                        <div className="col-span-2 row-start-2 flex flex-wrap items-center gap-2 md:col-span-1 md:col-start-2 md:row-start-1">
                            {selectors}
                        </div>
                    )}
                    <div
                        className={cn(
                            "flex shrink-0 items-center gap-2 md:gap-3",
                            selectors && "col-start-2 row-start-1 md:col-start-3",
                        )}
                    >
                        {controls}
                    </div>
                </div>
                {children}
            </div>
            {notice}
        </header>
    );
};
