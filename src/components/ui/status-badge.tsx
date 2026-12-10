import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/utils/cn";

const statusBadgeVariants = cva(
    "inline-flex w-fit items-center rounded-lg px-[18px] py-3 text-sm leading-[1.45] font-medium",
    {
        variants: {
            variant: {
                info: "bg-info text-info-foreground",
                success: "bg-success text-success-foreground",
                warning: "bg-warning text-warning-foreground",
                destructive: "bg-destructive-surface text-destructive",
            },
        },
        defaultVariants: { variant: "info" },
    },
);

export function StatusBadge({
    className,
    variant,
    ...props
}: ComponentProps<"span"> & VariantProps<typeof statusBadgeVariants>) {
    return <span className={cn(statusBadgeVariants({ variant }), className)} {...props} />;
}
