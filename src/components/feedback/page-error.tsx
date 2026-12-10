"use client";

import Link from "next/link";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";

type Props = {
    retry: () => void;
    returnHref?: string;
    returnLabel?: string;
};

export function PageError({ retry, returnHref = "/", returnLabel = "Voltar para a Loja" }: Props) {
    const [isPending, startTransition] = useTransition();

    return (
        <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8">
            <div role="alert" className="space-y-2">
                <h1 className="text-2xl font-semibold">Não foi possível carregar esta página</h1>
                <p className="text-sm text-muted-foreground">
                    Ocorreu um problema inesperado. Tente novamente em instantes.
                </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
                <Button disabled={isPending} onClick={() => startTransition(retry)}>
                    {isPending ? "Tentando novamente..." : "Tentar novamente"}
                </Button>
                <Link href={returnHref} className="text-sm underline">
                    {returnLabel}
                </Link>
            </div>
            {isPending && <p role="status">Carregando página novamente...</p>}
        </main>
    );
}
