"use client";

import { useState } from "react";
import { DeliveryAddressForm } from "@/components/forms/delivery-address-form";
import { DeliveryAddressText } from "@/components/forms/delivery-address-text";
import { useCheckoutStore } from "@/components/providers/context-stores-provider";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { BackButton } from "@/components/layout/back-navigation";
import type { CheckoutDeliveryDestination } from "@/schemas/checkout";
import { MAX_CUSTOMER_ADDRESSES, type CustomerAddress } from "@/schemas/customer-address";

type Props = {
    contextId: string;
    addressBook: { userId: string; addresses: CustomerAddress[] } | null;
    selectedId: string | null | undefined;
    onSelect: (id: string | null) => void;
    onBack: () => void;
    onContinue: (destination: CheckoutDeliveryDestination) => void;
};

export function CheckoutAddressForm({
    contextId,
    addressBook,
    selectedId,
    onSelect,
    onBack,
    onContinue,
}: Props) {
    const userId = addressBook?.userId ?? null;
    const draft = useCheckoutStore((state) =>
        state.address?.userId === userId ? state.address.value : undefined,
    );
    const setAddress = useCheckoutStore((state) => state.setAddress);
    const [showAddresses, setShowAddresses] = useState(false);
    const [saveAddress, setSaveAddress] = useState(false);
    const addresses = addressBook?.addresses ?? [];
    const primary = addresses.find((address) => address.isPrimary);
    const selected =
        selectedId === null
            ? undefined
            : (addresses.find(({ id }) => id === selectedId) ?? primary);
    const canSave = addressBook && addresses.length < MAX_CUSTOMER_ADDRESSES;

    return (
        <section className="section-card min-w-0 space-y-4">
            <header className="space-y-2">
                <BackButton onClick={onBack}>Voltar aos dados</BackButton>
                <h2 className="text-xl font-semibold">Endereço de entrega</h2>
            </header>

            {selected && addressBook ? (
                <>
                    <div className="space-y-2 rounded-lg border p-4">
                        <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium wrap-break-word">
                                {selected.label || "Endereço salvo"}
                            </p>
                            {selected.isPrimary && (
                                <StatusBadge variant="info">Principal</StatusBadge>
                            )}
                        </div>
                        <DeliveryAddressText address={selected} />
                    </div>
                    <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        aria-expanded={showAddresses}
                        aria-controls="checkout-saved-addresses"
                        onClick={() => setShowAddresses(!showAddresses)}
                    >
                        {showAddresses ? "Fechar lista de endereços" : "Trocar endereço"}
                    </Button>
                    <div
                        id="checkout-saved-addresses"
                        hidden={!showAddresses}
                        className="space-y-3"
                    >
                        <fieldset className="space-y-2">
                            <legend className="mb-2 text-sm font-medium">Endereços salvos</legend>
                            {addresses.map((address) => (
                                <label
                                    key={address.id}
                                    className="flex cursor-pointer gap-3 rounded-lg border p-3"
                                >
                                    <input
                                        type="radio"
                                        name="checkout-address"
                                        value={address.id}
                                        checked={selected.id === address.id}
                                        className="mt-1 size-4 shrink-0 accent-primary"
                                        onChange={() => onSelect(address.id)}
                                    />
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium wrap-break-word">
                                            {address.label ||
                                                (address.isPrimary
                                                    ? "Endereço principal"
                                                    : "Endereço salvo")}
                                        </p>
                                        <DeliveryAddressText address={address} />
                                    </div>
                                </label>
                            ))}
                        </fieldset>
                        <Button
                            type="button"
                            variant="outline"
                            className="w-full"
                            onClick={() => {
                                onSelect(null);
                                setShowAddresses(false);
                            }}
                        >
                            Digitar outro endereço
                        </Button>
                    </div>
                    <Button
                        type="button"
                        className="w-full"
                        onClick={() =>
                            onContinue({
                                type: "saved",
                                addressId: selected.id,
                                userId: addressBook.userId,
                            })
                        }
                    >
                        Revisar pedido
                    </Button>
                </>
            ) : (
                <>
                    {primary && (
                        <Button
                            type="button"
                            variant="outline"
                            className="w-full"
                            onClick={() => {
                                onSelect(primary.id);
                                setShowAddresses(true);
                            }}
                        >
                            Usar um endereço salvo
                        </Button>
                    )}
                    <DeliveryAddressForm
                        contextId={contextId}
                        idPrefix="checkout"
                        initialAddress={draft}
                        submitLabel="Revisar pedido"
                        submittingLabel="Revisando..."
                        onSubmit={(address) => {
                            setAddress(address, userId);
                            onContinue({
                                type: "manual",
                                address,
                                saveForUserId:
                                    saveAddress && canSave ? addressBook.userId : undefined,
                            });
                        }}
                    >
                        {canSave && (
                            <label className="flex items-start gap-2 text-sm font-medium">
                                <input
                                    type="checkbox"
                                    className="mt-0.5 size-4 shrink-0 accent-primary"
                                    checked={saveAddress}
                                    onChange={(event) => setSaveAddress(event.target.checked)}
                                />
                                Salvar este endereço na minha conta
                            </label>
                        )}
                        {addressBook && !canSave && (
                            <p className="text-sm text-muted-foreground">
                                Você já tem {MAX_CUSTOMER_ADDRESSES} endereços salvos. Pode usar
                                este endereço nesta compra.
                            </p>
                        )}
                    </DeliveryAddressForm>
                </>
            )}
        </section>
    );
}
