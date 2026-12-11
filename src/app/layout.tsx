import type { Metadata } from "next";
import { Inter as FontSans } from "next/font/google";
import "./globals.css";

import { cn } from "@/utils/cn";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { ContextStoreRegistryProvider } from "@/components/providers/context-store-registry-provider";
import { EnvironmentNavigation } from "@/components/layout/environment-navigation";
import { Suspense } from "react";

const fontSans = FontSans({
    subsets: ["latin"],
    variable: "--font-inter",
});

export const metadata: Metadata = {
    title: "Sushi Store",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="pt-br" suppressHydrationWarning>
            <body
                className={cn(
                    "flex min-h-dvh flex-col bg-background font-sans antialiased",
                    fontSans.variable,
                )}
            >
                <ThemeProvider>
                    <ContextStoreRegistryProvider>
                        <Suspense fallback={null}>
                            <EnvironmentNavigation />
                        </Suspense>
                        {children}
                    </ContextStoreRegistryProvider>
                    <Toaster />
                </ThemeProvider>
            </body>
        </html>
    );
}
