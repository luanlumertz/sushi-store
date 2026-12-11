import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/utils/cn";

const backClasses =
    "inline-flex min-h-8 origin-left items-center gap-2 rounded-sm text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring motion-safe:transition-transform motion-safe:hover:scale-[1.03]";

export function BackLink({ className, children, ...props }: ComponentProps<typeof Link>) {
    return (
        <Link {...props} className={cn(backClasses, className)}>
            <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
            {children}
        </Link>
    );
}

export function BackButton({
    className,
    children,
    ...props
}: Omit<ComponentProps<"button">, "type">) {
    return (
        <button
            {...props}
            type="button"
            className={cn(
                backClasses,
                "disabled:pointer-events-none disabled:opacity-45",
                className,
            )}
        >
            <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
            {children}
        </button>
    );
}
