import type { ReactNode } from "react";
import { Footer } from "@/components/layout/footer";

export function EmailFlowLayout({
    title,
    description,
    children,
    aside,
}: {
    title: string;
    description: ReactNode;
    children: ReactNode;
    aside: ReactNode;
}) {
    return (
        <>
            <main className="site-container space-y-6 py-5 md:py-12">
                <header className="space-y-2">
                    <h1 className="page-title">{title}</h1>
                    <p className="text-muted-foreground">{description}</p>
                </header>
                <div className="grid items-start gap-6 md:grid-cols-[2fr_1fr]">
                    <section className="section-card min-w-0 space-y-4">{children}</section>
                    <aside className="section-card min-w-0 space-y-3">{aside}</aside>
                </div>
            </main>
            <Footer />
        </>
    );
}
