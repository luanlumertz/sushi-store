"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore, useTransition } from "react";
import { ArrowLeft, LogOut, ShoppingCart, Sun, X } from "lucide-react";
import { startDemoSession } from "@/app/actions/demo/session";
import { logoutStoreAdminAction } from "@/app/actions/store/admin-auth";
import { Header } from "@/components/layout/header";
import { CartSidebar } from "@/components/cart/sidebar";
import { ContextStoresProvider } from "@/components/providers/context-stores-provider";
import { useActiveDemoContext } from "@/components/providers/context-store-registry-provider";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

const ThemeToggle = dynamic(
    () => import("@/components/layout/theme-toggle").then((module) => module.ThemeToggle),
    {
        ssr: false,
        loading: () => (
            <Button variant="outline" size="icon" aria-label="Carregando tema" disabled>
                <Sun aria-hidden="true" />
            </Button>
        ),
    },
);
const DemoCartReview = dynamic(
    () => import("@/components/checkout/demo-cart-review").then((module) => module.DemoCartReview),
    { loading: () => <p role="status">Carregando revisão...</p> },
);

type Mode = "STORE" | "DEMO";
type NavigationLink = {
    href: string;
    label: string;
    mobileLabel?: string;
    isCurrentSection?: boolean;
    keepCurrentPage?: boolean;
};

const noticeDismissalKeys = {
    STORE: "sushi-store:banner-dismissed:STORE",
    DEMO: "sushi-store:banner-dismissed:DEMO",
} satisfies Record<Mode, string>;

function subscribeToNoticeStorage(onChange: () => void) {
    window.addEventListener("storage", onChange);
    return () => window.removeEventListener("storage", onChange);
}

function readNoticeDismissal(mode: Mode) {
    try {
        return sessionStorage.getItem(noticeDismissalKeys[mode]) === "true";
    } catch {
        return false;
    }
}

const getServerNoticeDismissal = () => null;

function HeaderSelect({
    label,
    value,
    options,
    disabled,
    onValueChange,
}: {
    label: string;
    value: string;
    options: readonly (readonly [value: string, text: string])[];
    disabled: boolean;
    onValueChange: (value: string) => void;
}) {
    return (
        <Select value={value} disabled={disabled} onValueChange={onValueChange}>
            <SelectTrigger aria-label={label} className="min-w-18.75 gap-1 px-3">
                <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="end">
                {options.map(([option, text]) => (
                    <SelectItem key={option} value={option}>
                        {text}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

function HeaderCart({ mode, contextId }: { mode: Mode; contextId: string | null }) {
    const contextKey = mode === "STORE" ? "STORE" : contextId ? `DEMO:${contextId}` : null;
    if (!contextKey) {
        return (
            <Button
                className="size-11 p-0 md:h-11.5 md:w-auto md:px-4.5 md:py-3"
                aria-label="Carregando carrinho"
                disabled
            >
                <ShoppingCart aria-hidden="true" />
                <span className="hidden md:inline">Carrinho</span>
            </Button>
        );
    }
    return (
        <ContextStoresProvider key={contextKey} contextKey={contextKey}>
            <CartSidebar cartAction={mode === "DEMO" ? <DemoCartReview /> : undefined} />
        </ContextStoresProvider>
    );
}

export function EnvironmentNavigation() {
    const pathname = usePathname();
    const router = useRouter();
    const { activeDemo } = useActiveDemoContext();
    const isDemo = pathname === "/demo" || pathname.startsWith("/demo/");
    const isDemoAdmin = pathname === "/demo/admin" || pathname.startsWith("/demo/admin/");
    const isStoreAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
    const isAdmin = isDemoAdmin || isStoreAdmin;
    const isStoreAdminLogin = pathname === "/admin/login" || pathname.startsWith("/admin/login/");
    const mode: Mode = isDemo ? "DEMO" : "STORE";
    const [requestedMode, setRequestedMode] = useState<Mode | null>(null);
    const [dismissedNotices, setDismissedNotices] = useState<Partial<Record<Mode, boolean>>>({});
    const storedNoticeDismissal = useSyncExternalStore<boolean | null>(
        subscribeToNoticeStorage,
        () => readNoticeDismissal(mode),
        getServerNoticeDismissal,
    );
    const [error, setError] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();
    const navigating = useRef(false);
    const seenModes = useRef(new Set<Mode>());

    function dismissNotice() {
        setDismissedNotices((current) => ({ ...current, [mode]: true }));
        try {
            sessionStorage.setItem(noticeDismissalKeys[mode], "true");
        } catch {
            // O aviso continua fechado enquanto a navegação estiver ativa.
        }
    }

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
            // Mantém o aviso lembrado nesta navegação se o armazenamento estiver bloqueado.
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

    const accountBase = isDemo ? "/demo" : "";
    const accountHref = accountBase + "/conta";
    const accountEntryPaths = [
        accountBase + "/login",
        accountBase + "/login/verificar",
        accountBase + "/cadastro",
    ];
    const accountLink: NavigationLink = {
        href: accountHref,
        label: "Minha conta",
        isCurrentSection: [
            ...accountEntryPaths,
            accountBase + "/confirmar-email",
            accountBase + "/recuperar-senha",
        ].includes(pathname),
        keepCurrentPage: pathname === accountHref || accountEntryPaths.includes(pathname),
    };
    const links: NavigationLink[] = isDemo
        ? [
              {
                  href: "/demo",
                  label: "Cardápio",
                  isCurrentSection: pathname.startsWith("/demo/produtos/"),
              },
              {
                  href: "/demo/pedidos",
                  label: "Meus pedidos",
                  mobileLabel: "Pedidos",
                  isCurrentSection: pathname.startsWith("/demo/pedidos/"),
              },
              accountLink,
          ]
        : [
              { href: "/", label: "Cardápio", isCurrentSection: pathname.startsWith("/produtos/") },
              {
                  href: "/pedidos",
                  label: "Meus pedidos",
                  mobileLabel: "Pedidos",
                  isCurrentSection: pathname.startsWith("/pedidos/"),
              },
              accountLink,
              { href: "/admin", label: "Administração", mobileLabel: "Admin" },
          ];

    const environmentSelector = (
        <HeaderSelect
            label="Ambiente"
            value={mode}
            disabled={isPending}
            options={[
                ["STORE", "Loja"],
                ["DEMO", "Demo"],
            ]}
            onValueChange={(value) => {
                if (value === "STORE" || value === "DEMO") requestMode(value);
            }}
        />
    );

    return (
        <>
            <Header
                homeHref={
                    isDemoAdmin
                        ? "/demo/admin"
                        : isDemo
                          ? "/demo"
                          : isStoreAdmin && !isStoreAdminLogin
                            ? "/admin"
                            : "/"
                }
                management={isAdmin}
                selectors={
                    isDemo ? (
                        <>
                            {environmentSelector}
                            <HeaderSelect
                                label="Área da Demo"
                                value={isDemoAdmin ? "admin" : "customer"}
                                options={[
                                    ["customer", "Cliente"],
                                    ["admin", "Admin"],
                                ]}
                                disabled={isPending}
                                onValueChange={(value) =>
                                    startTransition(() =>
                                        router.push(value === "admin" ? "/demo/admin" : "/demo"),
                                    )
                                }
                            />
                        </>
                    ) : undefined
                }
                controls={
                    <>
                        {!isDemo && environmentSelector}
                        <ThemeToggle />
                        {isStoreAdminLogin && (
                            <Button
                                asChild
                                variant="outline"
                                aria-label="Voltar à Loja"
                                className="size-11 p-0 sm:w-auto sm:px-4"
                            >
                                <Link href="/">
                                    <ArrowLeft aria-hidden="true" />
                                    <span className="hidden sm:inline">Voltar</span>
                                </Link>
                            </Button>
                        )}
                        {isStoreAdmin && !isStoreAdminLogin && (
                            <form action={logoutStoreAdminAction}>
                                <Button
                                    type="submit"
                                    aria-label="Sair da administração"
                                    variant="outline"
                                    className="size-11 p-0 sm:w-auto sm:px-4"
                                >
                                    <LogOut aria-hidden="true" />
                                    <span className="hidden sm:inline">Sair</span>
                                </Button>
                            </form>
                        )}
                        {!isAdmin && (
                            <HeaderCart
                                key={pathname}
                                mode={mode}
                                contextId={activeDemo?.contextId ?? null}
                            />
                        )}
                    </>
                }
                notice={
                    !isStoreAdmin &&
                    storedNoticeDismissal === false &&
                    !dismissedNotices[mode] && (
                        <div className="bg-info text-info-foreground">
                            <div className="site-container flex items-start gap-4 py-3">
                                <div className="min-w-0 flex-1 space-y-1.5">
                                    <p className="text-[13px] font-semibold">
                                        {isDemo
                                            ? "DEMONSTRAÇÃO · Dados fictícios"
                                            : "MODO LOJA · Compras reais desabilitadas"}
                                    </p>
                                    <p className="text-xs">
                                        {isDemo
                                            ? "Pedidos fictícios e pagamentos de teste. As alterações afetam apenas esta sessão."
                                            : "Explore o cardápio. Selecione Demo para experimentar pedidos e pagamentos de teste."}
                                    </p>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Fechar aviso"
                                    className="-my-1 shrink-0 text-info-foreground hover:bg-info-foreground/10 hover:text-info-foreground self-center"
                                    onClick={dismissNotice}
                                >
                                    <X aria-hidden="true" />
                                </Button>
                            </div>
                        </div>
                    )
                }
            >
                {!isAdmin && (
                    <nav
                        aria-label="Navegação principal"
                        className="-ml-2.5 flex min-h-4.75 flex-wrap items-center gap-x-1.5 gap-y-3 text-[13px]"
                    >
                        {links.map(
                            ({ href, label, mobileLabel, isCurrentSection, keepCurrentPage }) => {
                                const current =
                                    pathname === href
                                        ? "page"
                                        : isCurrentSection
                                          ? "location"
                                          : undefined;
                                const className =
                                    "group -my-2 inline-flex min-h-11 items-center rounded-md font-medium text-muted-foreground transition-colors aria-[current]:text-foreground";
                                const content = (
                                    <span className="relative rounded-md px-2.5 py-1.5 whitespace-nowrap motion-safe:transition-colors group-hover:bg-muted/80 group-focus-visible:bg-muted/80 group-aria-[current]:bg-muted after:pointer-events-none after:absolute after:bottom-0.5 after:left-1/2 after:h-0.5 after:w-5 after:-translate-x-1/2 after:rounded-full after:bg-current after:opacity-0 motion-safe:after:transition-opacity group-hover:after:opacity-25 group-focus-visible:after:opacity-25 group-aria-[current]:after:bg-ring group-aria-[current]:after:opacity-100">
                                        {mobileLabel ? (
                                            <>
                                                <span className="md:hidden">{mobileLabel}</span>
                                                <span className="hidden md:inline">{label}</span>
                                            </>
                                        ) : (
                                            label
                                        )}
                                    </span>
                                );
                                return keepCurrentPage ? (
                                    <span
                                        key={href}
                                        aria-current={current}
                                        className={`${className} cursor-pointer`}
                                    >
                                        {content}
                                    </span>
                                ) : (
                                    <Link
                                        key={href}
                                        href={href}
                                        aria-label={label}
                                        aria-current={current}
                                        className={`${className} hover:text-foreground focus-visible:text-foreground`}
                                    >
                                        {content}
                                    </Link>
                                );
                            },
                        )}
                    </nav>
                )}
                {isPending && (
                    <p role="status" className="text-xs text-muted-foreground">
                        Abrindo ambiente...
                    </p>
                )}
                {error && !requestedMode && (
                    <p role="alert" className="text-sm text-destructive">
                        {error}
                    </p>
                )}
            </Header>

            <Dialog
                open={requestedMode !== null}
                onOpenChange={(open) => {
                    if (!open && !isPending) {
                        setRequestedMode(null);
                        setError(null);
                    }
                }}
            >
                <DialogContent
                    showCloseButton={false}
                    className="border bg-card p-5 sm:max-w-lg md:p-7"
                >
                    <DialogHeader>
                        <DialogTitle>
                            {requestedMode === "DEMO"
                                ? "Experimentar a Demo"
                                : "Voltar para a Loja"}
                        </DialogTitle>
                        <DialogDescription>
                            {requestedMode === "DEMO"
                                ? "Faça pedidos fictícios, pague com cartão de teste e explore a administração da sua própria sessão. Nenhum pagamento real será realizado."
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
        </>
    );
}
