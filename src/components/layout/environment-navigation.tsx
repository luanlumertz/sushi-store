"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { startDemoSession } from "@/app/actions/demo/session";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

type Mode = "STORE" | "DEMO";

const adminLinks = [
    ["", "Dashboard"],
    ["/produtos", "Produtos"],
    ["/pedidos", "Pedidos"],
    ["/cancelamentos", "Cancelamentos"],
    ["/configuracoes", "Configurações"],
] as const;

export function EnvironmentNavigation() {
    const pathname = usePathname();
    const router = useRouter();
    const isDemo = pathname === "/demo" || pathname.startsWith("/demo/");
    const isDemoAdmin = pathname === "/demo/admin" || pathname.startsWith("/demo/admin/");
    const isStoreAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
    const mode: Mode = isDemo ? "DEMO" : "STORE";
    const [requestedMode, setRequestedMode] = useState<Mode | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();
    const navigating = useRef(false);
    const seenModes = useRef(new Set<Mode>());

    function hasSeenMode(target: Mode) {
        if (seenModes.current.has(target)) return true;
        try {
            return sessionStorage.getItem(`sushi-store:mode-notice:${target}`) === "seen";
        } catch {
            return false;
        }
    }

    function rememberMode(target: Mode) {
        seenModes.current.add(target);
        try {
            sessionStorage.setItem(`sushi-store:mode-notice:${target}`, "seen");
        } catch {
            // O aviso ainda é lembrado durante a navegação se o armazenamento estiver bloqueado.
        }
    }

    function navigateToMode(target: Mode) {
        if (navigating.current) return;
        navigating.current = true;
        setError(null);
        startTransition(async () => {
            try {
                if (target === "DEMO") {
                    const result = await startDemoSession();
                    if (!result.ok) {
                        setError("Não foi possível entrar na Demo. Tente novamente.");
                        return;
                    }
                }
                rememberMode(target);
                setRequestedMode(null);
                router.push(target === "DEMO" ? "/demo" : "/");
            } catch {
                setError("Não foi possível trocar de ambiente. Tente novamente.");
            } finally {
                navigating.current = false;
            }
        });
    }

    function requestMode(target: Mode) {
        if (target === mode || isPending || navigating.current) return;
        setError(null);
        if (hasSeenMode(target)) navigateToMode(target);
        else setRequestedMode(target);
    }

    const links =
        isDemoAdmin || isStoreAdmin
            ? adminLinks.map(([suffix, label]) => ({
                  href: `${isDemo ? "/demo/admin" : "/admin"}${suffix}`,
                  label,
              }))
            : isDemo
              ? [
                    { href: "/demo", label: "Cardápio" },
                    { href: "/demo/pedidos", label: "Meus pedidos" },
                    { href: "/demo/conta", label: "Minha conta" },
                ]
              : [
                    { href: "/", label: "Cardápio" },
                    { href: "/admin", label: "Administração da Loja" },
                ];

    return (
        <section aria-label="Ambiente e navegação" className="border-b bg-muted/30">
            <div className="mx-auto w-full max-w-4xl space-y-3 px-4 py-4">
                <div className="flex flex-wrap items-end gap-4">
                    <label className="space-y-1 text-sm">
                        <span className="block font-medium">Ambiente</span>
                        <select
                            value={mode}
                            disabled={isPending}
                            onChange={(event) => requestMode(event.target.value as Mode)}
                            className="h-9 rounded-md border bg-background px-3"
                        >
                            <option value="STORE">Loja</option>
                            <option value="DEMO">Demo</option>
                        </select>
                    </label>
                    {isDemo && (
                        <label className="space-y-1 text-sm">
                            <span className="block font-medium">Área da Demo</span>
                            <select
                                value={isDemoAdmin ? "ADMIN" : "CUSTOMER"}
                                disabled={isPending}
                                onChange={(event) =>
                                    startTransition(() => {
                                        router.push(
                                            event.target.value === "ADMIN"
                                                ? "/demo/admin"
                                                : "/demo",
                                        );
                                    })
                                }
                                className="h-9 rounded-md border bg-background px-3"
                            >
                                <option value="CUSTOMER">Cliente</option>
                                <option value="ADMIN">Admin</option>
                            </select>
                        </label>
                    )}
                    <p className="text-sm font-semibold">
                        {isDemo ? `Modo Demo — ${isDemoAdmin ? "Admin" : "Cliente"}` : "Modo Loja"}
                    </p>
                </div>
                <p className="text-sm text-muted-foreground">
                    {isDemo
                        ? "Demonstração com pedidos fictícios e pagamentos de teste. As alterações afetam apenas esta sessão."
                        : "Compras reais estão desabilitadas. Selecione Demo para experimentar o sistema."}
                </p>
                <nav
                    aria-label="Navegação principal"
                    className="flex flex-wrap gap-x-4 gap-y-2 text-sm"
                >
                    {links.map(({ href, label }) => (
                        <Link
                            key={href}
                            href={href}
                            aria-current={pathname === href ? "page" : undefined}
                            className="underline aria-[current=page]:font-semibold"
                        >
                            {label}
                        </Link>
                    ))}
                    {isStoreAdmin && (
                        <Link href="/" className="underline">
                            Ver Loja
                        </Link>
                    )}
                </nav>
                {isPending && (
                    <p role="status" className="text-sm">
                        Abrindo ambiente...
                    </p>
                )}
                {error && !requestedMode && (
                    <p role="alert" className="text-sm text-destructive">
                        {error}
                    </p>
                )}
            </div>
            <Dialog
                open={requestedMode !== null}
                onOpenChange={(open) => {
                    if (!open && !isPending) {
                        setRequestedMode(null);
                        setError(null);
                    }
                }}
            >
                <DialogContent showCloseButton={false}>
                    <DialogHeader>
                        <DialogTitle>
                            {requestedMode === "DEMO"
                                ? "Experimentar a Demo"
                                : "Voltar para a Loja"}
                        </DialogTitle>
                        <DialogDescription>
                            {requestedMode === "DEMO"
                                ? "Na Demo, você pode fazer pedidos fictícios, pagar com cartão de teste e explorar a administração da sua própria sessão. Nenhum pagamento real será realizado."
                                : "A Loja exibe o cardápio oficial. As compras reais estão desabilitadas neste projeto de portfólio."}
                        </DialogDescription>
                    </DialogHeader>
                    <p className="text-sm text-muted-foreground">
                        Os carrinhos de cada ambiente permanecem separados. Este aviso aparece uma
                        vez por ambiente nesta aba.
                    </p>
                    {error && (
                        <p role="alert" className="text-sm text-destructive">
                            {error}
                        </p>
                    )}
                    <DialogFooter>
                        <Button
                            variant="outline"
                            disabled={isPending}
                            onClick={() => {
                                setRequestedMode(null);
                                setError(null);
                            }}
                        >
                            Cancelar
                        </Button>
                        <Button
                            disabled={isPending}
                            onClick={() => {
                                if (requestedMode) navigateToMode(requestedMode);
                            }}
                        >
                            {isPending ? "Abrindo..." : "Continuar"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </section>
    );
}
