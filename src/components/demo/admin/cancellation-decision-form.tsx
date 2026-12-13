"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
    approveDemoOrderCancellationRequestAction,
    rejectDemoOrderCancellationRequestAction,
} from "@/app/actions/demo/order";
import { showRefundFeedback } from "@/components/demo/admin/refund-feedback";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import {
    MAX_CANCELLATION_COMMENT_LENGTH,
    type DecideDemoOrderCancellationInput,
} from "@/schemas/order";

type Props = {
    input: DecideDemoOrderCancellationInput;
    reject: boolean;
    reviewPath: string;
    total: string;
};

export function CancellationDecisionForm({ input, reject, reviewPath, total }: Props) {
    const router = useRouter();
    const [comment, setComment] = useState("");
    const [error, setError] = useState<string>();
    const [isPending, startTransition] = useTransition();

    function decide() {
        if (isPending) return;
        const decisionComment = comment.trim();
        if (reject && !decisionComment) {
            setError("Informe o motivo da recusa.");
            return;
        }

        setError(undefined);
        startTransition(async () => {
            try {
                if (reject) {
                    await rejectDemoOrderCancellationRequestAction({ ...input, decisionComment });
                    toast.success("Solicitação de cancelamento recusada.");
                } else {
                    const { refundStatus } = await approveDemoOrderCancellationRequestAction({
                        ...input,
                        decisionComment,
                    });
                    showRefundFeedback(refundStatus, "approve");
                }
                router.replace(`/demo/admin/pedidos/${input.orderId}#cancelamento`);
            } catch {
                toast.error(
                    "Não foi possível concluir a decisão. Confira os dados atualizados do pedido.",
                );
                router.refresh();
            }
        });
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (reject) decide();
    }

    return (
        <form onSubmit={handleSubmit} noValidate>
            <fieldset disabled={isPending} className="min-w-0 space-y-4">
                <Field data-invalid={!!error}>
                    <FieldLabel htmlFor="cancellation-decision-comment">
                        {reject ? "Motivo da recusa" : "Resposta ao cliente (opcional)"}
                    </FieldLabel>
                    <Textarea
                        id="cancellation-decision-comment"
                        value={comment}
                        rows={1}
                        className="min-h-11.5"
                        placeholder={
                            reject
                                ? "Explique por que a solicitação foi recusada"
                                : "Cancelamento aprovado pela equipe."
                        }
                        maxLength={MAX_CANCELLATION_COMMENT_LENGTH}
                        required={reject}
                        aria-invalid={!!error}
                        aria-describedby={error ? "cancellation-decision-error" : undefined}
                        onChange={(event) => {
                            setComment(event.target.value);
                            setError(undefined);
                        }}
                    />
                    <FieldError id="cancellation-decision-error">{error}</FieldError>
                </Field>
                {reject ? (
                    <p className="text-xs text-muted-foreground">
                        O motivo é obrigatório. O pagamento será mantido.
                    </p>
                ) : (
                    <ul className="space-y-3 text-sm text-muted-foreground">
                        <li>Valor pago · {total}</li>
                        <li>Reembolso integral · {total}</li>
                        <li>Forma de devolução · Cartão de teste</li>
                    </ul>
                )}
                {reject ? (
                    <Button type="submit" variant="destructive" className="w-full">
                        {isPending ? "Salvando decisão..." : "Confirmar recusa"}
                    </Button>
                ) : (
                    <ConfirmationDialog
                        trigger={
                            <Button
                                type="button"
                                variant="destructive"
                                className="w-full"
                                disabled={isPending}
                            >
                                {isPending ? "Salvando decisão..." : "Aprovar e reembolsar"}
                            </Button>
                        }
                        title="Aprovar cancelamento?"
                        description={`O pedido será cancelado e o reembolso de teste de ${total} será solicitado.`}
                        cancelLabel="Voltar à análise"
                        confirmLabel="Confirmar aprovação"
                        onConfirm={decide}
                    />
                )}
            </fieldset>
            <div className="mt-4 space-y-3">
                <Button asChild variant="outline" className="w-full">
                    <Link
                        href={reject ? reviewPath : "/demo/admin/cancelamentos"}
                        aria-disabled={isPending}
                        className={isPending ? "pointer-events-none opacity-45" : undefined}
                        tabIndex={isPending ? -1 : undefined}
                    >
                        {reject ? "Voltar à análise" : "Voltar sem aprovar"}
                    </Link>
                </Button>
                {!reject && (
                    <Button asChild variant="link" className="w-full">
                        <Link
                            href={`${reviewPath}&decisao=recusar`}
                            aria-disabled={isPending}
                            className={isPending ? "pointer-events-none opacity-45" : undefined}
                            tabIndex={isPending ? -1 : undefined}
                        >
                            Recusar solicitação
                        </Link>
                    </Button>
                )}
            </div>
        </form>
    );
}
