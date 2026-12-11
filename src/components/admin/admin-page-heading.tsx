import type { ReactNode } from "react";

export function AdminPageHeading({
    title,
    description,
    children,
}: {
    title: string;
    description?: ReactNode;
    children?: ReactNode;
}) {
    return (
        <header className="space-y-3">
            {children}
            <p className="page-kicker uppercase">Sushi Store / Administração</p>
            <h1 className="page-title wrap-break-word">{title}</h1>
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </header>
    );
}
