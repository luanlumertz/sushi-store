"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { deleteCustomerAccountAction } from "@/app/actions/customer-auth";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import type { ContextType } from "@/generated/prisma/client";

export function DeleteCustomerAccount({
    type,
    contextId,
    userId,
}: {
    type: ContextType;
    contextId: string;
    userId: string;
}) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    function confirmDeletion() {
        startTransition(async () => {
            try {
                const result = await deleteCustomerAccountAction(type, contextId, userId);
                if (!result.ok) {
                    toast.error("Sua sessão mudou. Entre novamente para excluir a conta.");
                    return;
                }
                toast.success("Conta excluída.");
                router.replace(type === "DEMO" ? "/demo" : "/");
                router.refresh();
            } catch {
                toast.error("Não foi possível excluir sua conta. Tente novamente.");
            }
        });
    }

    return (
        <ConfirmationDialog
            trigger={
                <Button
                    type="button"
                    variant="ghost"
                    className="w-full text-destructive hover:text-destructive"
                    disabled={isPending}
                >
                    {isPending ? "Excluindo conta…" : "Excluir conta"}
                </Button>
            }
            title="Excluir sua conta?"
            description="Sua conta e seus endereços salvos serão apagados. Você perderá o acesso ao seu histórico de pedidos pela conta."
            cancelLabel="Manter conta"
            confirmLabel="Excluir conta"
            onConfirm={confirmDeletion}
        />
    );
}
