import Link from "next/link";
import { Button } from "@/components/ui/button";

type Props = {
    returnHref?: string;
    returnLabel?: string;
};

export function PageNotFound({ returnHref = "/", returnLabel = "Voltar para a Loja" }: Props) {
    return (
        <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8">
            <header className="space-y-2">
                <p className="text-sm text-muted-foreground">404</p>
                <h1 className="text-2xl font-semibold">Página não encontrada</h1>
                <p className="text-sm text-muted-foreground">
                    O endereço não existe ou este conteúdo não está disponível para você.
                </p>
            </header>
            <Button asChild>
                <Link href={returnHref}>{returnLabel}</Link>
            </Button>
        </main>
    );
}
