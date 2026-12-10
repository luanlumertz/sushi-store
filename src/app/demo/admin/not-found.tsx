import { PageNotFound } from "@/components/feedback/page-not-found";

export default function NotFound() {
    return (
        <PageNotFound returnHref="/demo/admin" returnLabel="Voltar para a administração da Demo" />
    );
}
