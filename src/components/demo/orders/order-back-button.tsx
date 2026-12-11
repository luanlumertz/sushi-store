"use client";

import { useRouter } from "next/navigation";
import { BackButton } from "@/components/layout/back-navigation";

export function OrderBackButton() {
    const router = useRouter();

    function goBack() {
        if (window.history.length > 1) {
            router.back();
        } else {
            router.replace("/demo");
        }
    }

    return <BackButton onClick={goBack}>Voltar</BackButton>;
}
