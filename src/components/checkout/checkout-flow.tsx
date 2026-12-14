"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import {
    getDemoCheckoutReviewAction,
    type getDemoCheckoutCartAction,
} from "@/app/actions/demo/checkout";
import type { CheckoutReviewRequest } from "@/schemas/checkout";
import { useCartStore, useCheckoutStore } from "@/components/providers/context-stores-provider";
import { CheckoutCustomerForm } from "@/components/checkout/customer-form";
import { CheckoutAddressForm } from "@/components/checkout/address-form";
import { DeliveryAddressText } from "@/components/forms/delivery-address-text";
import { CartReview } from "@/components/checkout/cart-review";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/layout/back-navigation";
import { DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatCurrency } from "@/utils/format-currency";
import { getDeliveryMinimumMessage } from "@/rules/delivery-minimum";
import { GeoapifyAttribution } from "@/components/geoapify-attribution";
import type { createDemoOrder } from "@/services/orders/order";
import type { getDemoCheckoutReview } from "@/services/orders/checkout";
import { CreateOrderInput } from "@/schemas/order";
import { CreateOrderButton } from "@/components/checkout/create-order-button";
import Link from "next/link";

type Props = {
    cart: Awaited<ReturnType<typeof getDemoCheckoutCartAction>>["cart"];
    cartRevision: string;
    suggestedName: string;
    addressBook: Awaited<ReturnType<typeof getDemoCheckoutCartAction>>["addressBook"];
    onOrderPendingChange: (pending: boolean) => void;
};

type CheckoutReview = Awaited<ReturnType<typeof getDemoCheckoutReview>>;

type CreatedOrder = Awaited<ReturnType<typeof createDemoOrder>>;

type ReviewDetails = Pick<CheckoutReviewRequest, "customer" | "fulfillment">;

type Step = "customer" | "address" | "review";

function CheckoutLayout({
    title,
    description,
    children,
    summary,
}: {
    title: string;
    description: string;
    children: ReactNode;
    summary?: ReactNode;
}) {
    return (
        <>
            <DialogHeader className="pr-8">
                <DialogTitle className="text-[30px] leading-[1.45] font-semibold md:text-[36px]">
                    {title}
                </DialogTitle>
                <DialogDescription>{description}</DialogDescription>
            </DialogHeader>
            <div className={summary ? "grid items-start gap-6 lg:grid-cols-[2fr_1fr]" : undefined}>
                {children}
                {summary}
            </div>
        </>
    );
}

function CheckoutSummary({ cart, review }: { cart: Props["cart"]; review?: CheckoutReview }) {
    return (
        <aside aria-label="Resumo do pedido" className="section-card min-w-0 space-y-4">
            <h2 className="text-xl font-semibold">Seu pedido</h2>
            <CartReview cart={review ?? cart} />
            {review && (
                <>
                    <div className="flex flex-wrap justify-between gap-2 text-muted-foreground">
                        <span>Frete</span>
                        <span className="tabular-nums">
                            {formatCurrency(review.deliveryFeeInCents)}
                        </span>
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 border-t pt-4 font-semibold">
                        <span>Total</span>
                        <span className="tabular-nums">{formatCurrency(review.totalInCents)}</span>
                    </div>
                </>
            )}
        </aside>
    );
}

export function CheckoutFlow({
    cart,
    cartRevision,
    suggestedName,
    addressBook,
    onOrderPendingChange,
}: Props) {
    const rememberOrder = useCartStore((state) => state.rememberOrder);
    const orderAttempt = useRef<{ signature: string; id: string } | null>(null);
    const [isPending, startTransition] = useTransition();
    const [step, setStep] = useState<Step>("customer");
    const [review, setReview] = useState<CheckoutReview | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [orderInput, setOrderInput] = useState<CreateOrderInput | null>(null);
    const [createdOrder, setCreatedOrder] = useState<CreatedOrder | null>(null);
    const [isCreatingOrder, setIsCreatingOrder] = useState(false);
    const [addresses, setAddresses] = useState(addressBook?.addresses ?? []);
    const [selectedAddressId, setSelectedAddressId] = useState<string | null>();

    const name = useCheckoutStore((state) => state.name);
    const fulfillmentType = useCheckoutStore((state) => state.fulfillmentType);

    function requestReview(details: ReviewDetails) {
        setOrderInput(null);
        setReview(null);
        setError(null);
        setStep("review");

        startTransition(async () => {
            try {
                const result = await getDemoCheckoutReviewAction({
                    contextId: cart.contextId,
                    items: cart.items.map((item) => ({
                        productId: item.productId,
                        quantity: item.quantity,
                        notes: item.notes,
                    })),
                    ...details,
                });
                if (!result.ok) {
                    if (result.addresses) setAddresses(result.addresses);
                    setError(result.error);
                    return;
                }

                if (result.savedAddresses) {
                    setAddresses(result.savedAddresses);
                    toast.success("Endereço salvo na sua conta.");
                } else if (result.addressSaveWarning) {
                    toast.warning(result.addressSaveWarning);
                }

                const input: Omit<CreateOrderInput, "checkoutRequestId"> = {
                    contextId: result.contextId,
                    items: result.items.map((item) => ({
                        productId: item.productId,
                        quantity: item.quantity,
                        notes: item.notes,
                    })),
                    customer: result.customer,
                    fulfillment: result.fulfillment,
                };

                const signature = JSON.stringify(input);

                if (!orderAttempt.current || orderAttempt.current.signature !== signature) {
                    orderAttempt.current = {
                        signature,
                        id: crypto.randomUUID(),
                    };
                }

                setOrderInput({
                    ...input,
                    checkoutRequestId: orderAttempt.current.id,
                });

                setReview(result);
            } catch {
                setError(
                    "Não foi possível revisar o pedido. Confira os itens, o endereço, a área de entrega e se o restaurante está aberto.",
                );
            }
        });
    }

    function handleOrderPendingChange(pending: boolean) {
        setIsCreatingOrder(pending);
        onOrderPendingChange(pending);
    }

    function handleBack() {
        setReview(null);
        setError(null);
        setStep(fulfillmentType === "DELIVERY" ? "address" : "customer");
    }

    if (createdOrder) {
        return (
            <CheckoutLayout
                title="Pedido Demo criado"
                description="Continue no acompanhamento para pagar com cartão de teste."
            >
                <div className="section-card space-y-4">
                    <StatusBadge variant="warning">Aguardando pagamento</StatusBadge>
                    <p className="break-all text-muted-foreground">
                        Identificador: {createdOrder.id}
                    </p>
                    <p className="font-semibold">
                        Total: {formatCurrency(createdOrder.totalInCents)}
                    </p>
                    <Button asChild className="w-full">
                        <Link href={`/demo/pedidos/${createdOrder.id}`}>Acompanhar pedido</Link>
                    </Button>
                </div>
            </CheckoutLayout>
        );
    }

    if (step === "customer") {
        return (
            <CheckoutLayout
                title="Finalizar pedido"
                description="Informe seus dados e escolha como receber."
                summary={<CheckoutSummary cart={cart} />}
            >
                <CheckoutCustomerForm
                    suggestedName={suggestedName}
                    deliveryMinimumMessage={getDeliveryMinimumMessage(
                        cart.subtotalInCents,
                        cart.deliveryMinimumSubtotalInCents,
                    )}
                    onContinue={(values) => {
                        if (values.fulfillmentType === "DELIVERY") {
                            setStep("address");
                            return;
                        }

                        requestReview({
                            customer: { name: values.name },
                            fulfillment: { fulfillmentType: "PICKUP" },
                        });
                    }}
                />
            </CheckoutLayout>
        );
    }

    if (step === "address") {
        return (
            <CheckoutLayout
                title="Finalizar pedido"
                description="Escolha ou informe um endereço para calcular o frete."
                summary={<CheckoutSummary cart={cart} />}
            >
                <CheckoutAddressForm
                    contextId={cart.contextId}
                    addressBook={addressBook ? { userId: addressBook.userId, addresses } : null}
                    selectedId={selectedAddressId}
                    onSelect={setSelectedAddressId}
                    onBack={() => setStep("customer")}
                    onContinue={(destination) =>
                        requestReview({
                            customer: { name },
                            fulfillment: {
                                fulfillmentType: "DELIVERY",
                                destination,
                            },
                        })
                    }
                />
            </CheckoutLayout>
        );
    }

    if (isPending || (!review && !error)) {
        return (
            <CheckoutLayout title="Revise e confirme" description="Conferindo os dados do pedido.">
                <p role="status" className="section-card text-muted-foreground">
                    Calculando o total do pedido…
                </p>
            </CheckoutLayout>
        );
    }

    if (!review) {
        return (
            <CheckoutLayout
                title="Revise e confirme"
                description="Confira os dados antes de tentar novamente."
            >
                <div className="section-card space-y-4">
                    <p
                        role="alert"
                        className="rounded-lg bg-destructive-surface p-3 text-destructive"
                    >
                        {error}
                    </p>

                    <BackButton onClick={handleBack}>
                        {fulfillmentType === "DELIVERY" ? "Voltar ao endereço" : "Voltar aos dados"}
                    </BackButton>
                </div>
            </CheckoutLayout>
        );
    }

    const fulfillment = review.fulfillment;

    return (
        <CheckoutLayout
            title="Revise e confirme"
            description="Confira seus dados e o total antes de criar o pedido de teste."
            summary={<CheckoutSummary cart={cart} review={review} />}
        >
            <div className="min-w-0 space-y-5">
                <section className="section-card space-y-4">
                    <h2 className="text-xl font-semibold">Seus dados</h2>
                    <p className="text-muted-foreground wrap-break-word">{review.customer.name}</p>

                    {fulfillment.fulfillmentType === "DELIVERY" && (
                        <DeliveryAddressText address={fulfillment.address} />
                    )}
                    <Button
                        type="button"
                        className="w-full"
                        disabled={isCreatingOrder}
                        onClick={() => setStep("customer")}
                    >
                        Editar dados
                    </Button>
                </section>

                <section className="section-card space-y-4">
                    <h2 className="text-xl font-semibold">Pagamento e entrega</h2>
                    <dl className="space-y-4">
                        <div className="space-y-2">
                            <dt className="font-medium">Recebimento</dt>
                            <dd className="rounded-lg border border-input px-3.5 py-3 text-muted-foreground">
                                {fulfillment.fulfillmentType === "DELIVERY"
                                    ? "Entrega"
                                    : "Retirada no estabelecimento"}
                            </dd>
                        </div>
                        <div className="space-y-2">
                            <dt className="font-medium">Forma de pagamento</dt>
                            <dd className="rounded-lg border border-input px-3.5 py-3 text-muted-foreground">
                                Cartão de teste via Stripe
                            </dd>
                        </div>
                    </dl>
                    {review.deliveryQuote && (
                        <div className="space-y-2">
                            <p className="text-sm text-muted-foreground">
                                Distância da rota:{" "}
                                {Math.ceil(review.deliveryQuote.distanceInMeters).toLocaleString(
                                    "pt-BR",
                                )}{" "}
                                m
                            </p>

                            <GeoapifyAttribution />
                            <Button
                                type="button"
                                variant="outline"
                                disabled={isCreatingOrder}
                                onClick={handleBack}
                            >
                                Editar endereço
                            </Button>
                        </div>
                    )}
                    <p className="text-xs text-muted-foreground">
                        Após confirmar o pedido, você poderá iniciar o pagamento de teste pelo
                        acompanhamento.
                    </p>
                    {orderInput && (
                        <CreateOrderButton
                            input={orderInput}
                            totalInCents={review.totalInCents}
                            onCreated={(order) => {
                                rememberOrder(order.id, cartRevision);
                                setCreatedOrder(order);
                            }}
                            onPendingChange={handleOrderPendingChange}
                        />
                    )}
                </section>
            </div>
        </CheckoutLayout>
    );
}
