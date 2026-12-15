"use client";

import { useState } from "react";
import { toast } from "sonner";
import { changeCustomerAddressAction } from "@/app/actions/customer-address";
import { DeliveryAddressForm } from "@/components/forms/delivery-address-form";
import { DeliveryAddressText } from "@/components/forms/delivery-address-text";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import {
    MAX_CUSTOMER_ADDRESSES,
    type CustomerAddress,
    type CustomerAddressMutation,
} from "@/schemas/customer-address";

import type { ContextType } from "@/generated/prisma/client";

type Props = { type: ContextType; contextId: string; userId: string; addresses: CustomerAddress[] };

export function CustomerAddressBook({ type, contextId, userId, addresses }: Props) {
    const [showAll, setShowAll] = useState(false);
    const [editor, setEditor] = useState<CustomerAddress | "new" | null>(null);
    const [label, setLabel] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const primary = addresses.find((address) => address.isPrimary);
    const otherAddresses = addresses.filter((address) => !address.isPrimary);
    const editing = editor && editor !== "new" ? editor : undefined;
    const atLimit = addresses.length >= MAX_CUSTOMER_ADDRESSES;

    function openEditor(address: CustomerAddress | "new") {
        setLabel(address === "new" ? "" : (address.label ?? ""));
        setEditor(address);
    }

    async function changeAddress(mutation: CustomerAddressMutation) {
        setIsSaving(true);
        try {
            const result = await changeCustomerAddressAction(type, contextId, userId, mutation);
            if (!result.ok) return result.message;
        } catch {
            return "Não foi possível salvar a alteração. Tente novamente.";
        } finally {
            setIsSaving(false);
        }
    }

    async function applyAddressChange(mutation: CustomerAddressMutation, successMessage: string) {
        const error = await changeAddress(mutation);
        if (error) toast.error(error);
        else toast.success(successMessage);
    }

    return (
        <section className="section-card min-w-0 space-y-4">
            <h2 className="text-xl font-semibold">
                {primary ? "Endereço principal" : "Endereços"}
            </h2>
            {primary ? (
                <div className="space-y-2">
                    {primary.label && (
                        <p className="font-medium wrap-break-word">{primary.label}</p>
                    )}
                    <DeliveryAddressText address={primary} />
                    <Button
                        type="button"
                        className="mt-2 w-full"
                        disabled={isSaving}
                        onClick={() => openEditor(primary)}
                    >
                        Editar endereço
                    </Button>
                </div>
            ) : (
                <p className="text-sm text-muted-foreground">
                    Salve um endereço para usar nas entregas.
                </p>
            )}

            <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={isSaving || atLimit}
                onClick={() => openEditor("new")}
            >
                Adicionar endereço
            </Button>
            {atLimit && (
                <p className="text-sm text-muted-foreground">
                    Você pode salvar até {MAX_CUSTOMER_ADDRESSES} endereços.
                </p>
            )}

            {primary && (
                <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    aria-expanded={showAll}
                    aria-controls="customer-addresses"
                    onClick={() => setShowAll(!showAll)}
                >
                    {showAll
                        ? "Ocultar endereços"
                        : otherAddresses.length
                          ? "Ver todos os endereços"
                          : "Gerenciar endereço"}
                </Button>
            )}

            <ul id="customer-addresses" hidden={!showAll || !primary} className="space-y-3">
                {addresses.map((address) => (
                    <li key={address.id} className="space-y-2 rounded-lg border p-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-medium wrap-break-word">
                                {address.label || "Endereço salvo"}
                            </p>
                            {address.isPrimary && (
                                <StatusBadge variant="info">Principal</StatusBadge>
                            )}
                        </div>
                        <DeliveryAddressText address={address} />
                        <div className="flex flex-wrap gap-2">
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isSaving}
                                onClick={() => openEditor(address)}
                            >
                                Editar endereço
                            </Button>
                            {!address.isPrimary && (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={isSaving}
                                    onClick={() =>
                                        void applyAddressChange(
                                            { action: "setPrimary", id: address.id },
                                            "Endereço principal atualizado.",
                                        )
                                    }
                                >
                                    Definir como principal
                                </Button>
                            )}
                            <ConfirmationDialog
                                trigger={
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        className="text-destructive"
                                        disabled={isSaving}
                                    >
                                        Remover
                                    </Button>
                                }
                                title="Remover endereço salvo?"
                                description={`Este endereço será removido da sua conta: ${address.street}, ${address.withoutNumber ? "s/n" : address.number}.`}
                                cancelLabel="Manter endereço"
                                confirmLabel="Remover endereço"
                                onConfirm={() =>
                                    void applyAddressChange(
                                        { action: "remove", id: address.id },
                                        "Endereço removido.",
                                    )
                                }
                            />
                        </div>
                    </li>
                ))}
            </ul>

            <Dialog
                open={editor !== null}
                onOpenChange={(open) => {
                    if (!open && !isSaving) setEditor(null);
                }}
            >
                {editor && (
                    <DialogContent
                        showCloseButton={!isSaving}
                        className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:max-w-xl sm:p-6"
                        onEscapeKeyDown={(event) => {
                            if (
                                event.target instanceof HTMLElement &&
                                event.target.closest(
                                    '[data-slot="state-combobox-popup"][data-open]',
                                )
                            ) {
                                event.preventDefault();
                            }
                        }}
                    >
                        <DialogHeader className="pr-6">
                            <DialogTitle>
                                {editing ? "Editar endereço" : "Adicionar endereço"}
                            </DialogTitle>
                            <DialogDescription>
                                Confira os dados para usar este endereço nas entregas.
                            </DialogDescription>
                        </DialogHeader>
                        <DeliveryAddressForm
                            type={type}
                            contextId={contextId}
                            key={editing?.id ?? "new"}
                            idPrefix="account-address"
                            initialAddress={editing}
                            submitLabel="Salvar endereço"
                            submittingLabel="Salvando..."
                            onCancel={() => setEditor(null)}
                            onSubmit={async (values) => {
                                const address = { ...values, label };
                                const error = await changeAddress(
                                    editing
                                        ? { action: "edit", id: editing.id, address }
                                        : { action: "create", address },
                                );
                                if (error) return error;
                                toast.success("Endereço salvo.");
                                setEditor(null);
                            }}
                        >
                            <Field>
                                <FieldLabel htmlFor="account-address-label">
                                    Nome do endereço (opcional)
                                </FieldLabel>
                                <Input
                                    id="account-address-label"
                                    placeholder="Ex.: Casa ou Trabalho"
                                    value={label}
                                    onChange={(event) => setLabel(event.target.value)}
                                    maxLength={32}
                                />
                            </Field>
                        </DeliveryAddressForm>
                    </DialogContent>
                )}
            </Dialog>
        </section>
    );
}
