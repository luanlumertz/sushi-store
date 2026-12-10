"use client";

import { PageError } from "@/components/feedback/page-error";

export default function Error({ retry }: { retry: () => void }) {
    return (
        <PageError
            retry={retry}
            returnHref="/admin"
            returnLabel="Voltar para a administração da Loja"
        />
    );
}
