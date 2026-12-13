import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
    returnHref?: string;
    returnLabel?: string;
};

export function PageNotFound({ returnHref = "/", returnLabel = "Voltar para a Loja" }: Props) {
    return (
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center px-5 py-8 sm:px-8 md:py-14">
            <div className="flex w-full flex-col items-center gap-6 rounded-2xl border bg-card p-6 text-center text-card-foreground shadow-sm sm:p-8 lg:p-12">
                <header className="space-y-4">
                    <p className="text-6xl leading-none font-semibold tracking-tight text-muted-foreground tabular-nums md:text-7xl">
                        404
                    </p>
                    <h1 className="text-[clamp(1.75rem,4vw,2.375rem)] leading-tight font-semibold tracking-tight">
                        Página não encontrada
                    </h1>
                    <p className="mx-auto max-w-[36ch] text-sm text-muted-foreground md:text-base">
                        Confira o endereço ou volte para continuar navegando.
                    </p>
                </header>

                <Button asChild className="h-auto min-h-11.5 max-w-full whitespace-normal">
                    <Link href={returnHref}>
                        <ArrowLeft aria-hidden="true" />
                        {returnLabel}
                    </Link>
                </Button>
            </div>
        </main>
    );
}
