"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { requestPaidDemoOrderCancellationAction } from "@/app/actions/demo/order";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
import { cancellationReasonLabels } from "@/data/cancellation-reason-labels";
import {
    cancellationRequestDetailsSchema,
    MAX_CANCELLATION_COMMENT_LENGTH,
    type AdvanceOrderInput,
} from "@/schemas/order";

export function CancellationRequestForm({
    input,
    total,
}: {
    input: AdvanceOrderInput;
    total: string;
}) {
    const router = useRouter();
    const [reason, setReason] = useState("");
    const [customerComment, setCustomerComment] = useState("");
    const [fieldErrors, setFieldErrors] = useState<{ reason?: string; customerComment?: string }>(
        {},
    );
    const [error, setError] = useState<string>();
    const [isPending, startTransition] = useTransition();
    const orderPath = `/demo/pedidos/${input.orderId}`;
    const requiresComment = reason === "OTHER";

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isPending) return;

        const parsed = cancellationRequestDetailsSchema.safeParse({ reason, customerComment });
        if (!parsed.success) {
            const { fieldErrors } = parsed.error.flatten();
            setFieldErrors({
                reason: fieldErrors.reason?.[0],
                customerComment: fieldErrors.customerComment?.[0],
            });
            return;
        }

        setFieldErrors({});
        setError(undefined);
        startTransition(async () => {
            try {
                const { requestId } = await requestPaidDemoOrderCancellationAction({
                    ...input,
                    ...parsed.data,
                });
                router.replace(`${orderPath}/cancelamento?solicitacao=${requestId}`);
            } catch {
                setError(
                    "Não foi possível enviar a solicitação. Confira o status atualizado do pedido.",
                );
                router.refresh();
            }
        });
    }

    return (
        <section className="section-card min-w-0 space-y-4">
            <StatusBadge variant="warning">Sujeito à análise</StatusBadge>
            <h2 className="text-xl font-semibold">Conte o que aconteceu</h2>
            <p className="text-sm text-muted-foreground">
                A equipe vai analisar sua solicitação. O cancelamento ainda está sujeito à
                aprovação.
            </p>
            <form onSubmit={submit} noValidate>
                <fieldset className="min-w-0 space-y-4" disabled={isPending}>
                    <Field data-invalid={!!fieldErrors.reason}>
                        <FieldLabel htmlFor="cancellation-reason">Motivo</FieldLabel>
                        <Select
                            value={reason}
                            onValueChange={(value) => {
                                setReason(value);
                                setFieldErrors({});
                            }}
                        >
                            <SelectTrigger
                                id="cancellation-reason"
                                className="w-full"
                                aria-required="true"
                                aria-invalid={!!fieldErrors.reason}
                                aria-describedby={
                                    fieldErrors.reason ? "cancellation-reason-error" : undefined
                                }
                            >
                                <SelectValue placeholder="Selecione um motivo" />
                            </SelectTrigger>
                            <SelectContent position="popper">
                                {Object.entries(cancellationReasonLabels).map(([value, label]) => (
                                    <SelectItem key={value} value={value}>
                                        {label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FieldError id="cancellation-reason-error">{fieldErrors.reason}</FieldError>
                    </Field>
                    <Field data-invalid={!!fieldErrors.customerComment}>
                        <FieldLabel htmlFor="cancellation-comment">
                            {requiresComment ? "Comentário obrigatório" : "Comentário opcional"}
                        </FieldLabel>
                        <Textarea
                            id="cancellation-comment"
                            className="min-h-11.5"
                            rows={1}
                            placeholder="Descreva o que aconteceu"
                            required={requiresComment}
                            maxLength={MAX_CANCELLATION_COMMENT_LENGTH}
                            value={customerComment}
                            onChange={(event) => {
                                setCustomerComment(event.target.value);
                                setFieldErrors((current) => ({
                                    ...current,
                                    customerComment: undefined,
                                }));
                            }}
                            aria-invalid={!!fieldErrors.customerComment}
                            aria-describedby={
                                fieldErrors.customerComment
                                    ? "cancellation-comment-error"
                                    : undefined
                            }
                        />
                        <FieldError id="cancellation-comment-error">
                            {fieldErrors.customerComment}
                        </FieldError>
                    </Field>
                    <p className="text-xs text-muted-foreground">
                        Se aprovado, o reembolso de {total} será feito no cartão de teste usado no
                        pedido.
                    </p>
                    {error && (
                        <p role="alert" className="text-sm text-destructive">
                            {error}
                        </p>
                    )}
                    <Button type="submit" className="w-full">
                        {isPending ? "Enviando solicitação..." : "Enviar solicitação"}
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        onClick={() => {
                            if (window.history.length > 1) router.back();
                            else router.replace(orderPath);
                        }}
                    >
                        Manter meu pedido
                    </Button>
                </fieldset>
            </form>
        </section>
    );
}
