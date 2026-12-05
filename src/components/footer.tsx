import { Separator } from "@/components/ui/separator";
import Link from "next/link";

export const Footer = () => {
    return (
        <footer className="mt-5">
            <Separator />
            <div className=" my-4 text-center text-sm opacity-50">Criado por Luan</div>
            <div className="mb-4 text-center text-sm">
                <Link href="/admin" className="text-muted-foreground underline">
                    Administração da Loja
                </Link>
            </div>
        </footer>
    );
};
