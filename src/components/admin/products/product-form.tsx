"use client";

import Image from "next/image";
import Link from "next/link";
import { ImageIcon } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ProductVisibilityActions } from "@/components/admin/products/product-visibility-actions";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
import { productImages } from "@/data/product-images";
import type { ProductStatus } from "@/generated/prisma/enums";
import { useFormChanges } from "@/hooks/use-form-changes";
import { type ProductInput, productInputSchema } from "@/schemas/product";
import type { Category } from "@/types/category";
import { parsePriceToCents } from "@/utils/parse-price-to-cents";

type Props = {
    mode: "STORE" | "DEMO";
    categories: Category[];
    product?: ProductInput & { id: string; status: ProductStatus; isAvailable: boolean };
    saveAction: (data: ProductInput) => Promise<unknown>;
    returnPath: string;
};

export function ProductForm({ mode, categories, product, saveAction, returnPath }: Props) {
    const router = useRouter();
    const [priceText, setPriceText] = useState(() =>
        product ? (product.priceInCents / 100).toFixed(2).replace(".", ",") : "",
    );
    const form = useForm<ProductInput>({
        resolver: zodResolver(productInputSchema),
        defaultValues: {
            name: product?.name ?? "",
            description: product?.description ?? "",
            categoryId: product?.categoryId ?? "",
            image: product?.image ?? "",
            priceInCents: product?.priceInCents ?? Number.NaN,
        },
    });
    const hasChanges = useFormChanges(form, productInputSchema);
    const { errors, isSubmitting } = form.formState;

    async function onSubmit(values: ProductInput) {
        if (product && !hasChanges) return;
        try {
            await saveAction(values);
            toast.success(product ? "Produto atualizado." : "Produto criado como rascunho.");
            router.push(returnPath);
            router.refresh();
        } catch {
            toast.error("Não foi possível salvar o produto. Tente novamente.");
        }
    }

    const saveButton = (
        <Button
            type="submit"
            className="w-full"
            disabled={isSubmitting || (!!product && !hasChanges)}
        >
            {isSubmitting ? "Salvando..." : product ? "Salvar alterações" : "Salvar rascunho"}
        </Button>
    );

    return (
        <form onSubmit={form.handleSubmit(onSubmit)}>
            <fieldset
                disabled={isSubmitting}
                className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(230px,1fr)]"
            >
                <div className="min-w-0 space-y-5">
                    <section className="section-card space-y-4">
                        <h2 className="text-lg font-semibold">Informações do produto</h2>
                        <Field data-invalid={!!errors.name}>
                            <FieldLabel htmlFor="product-name">Nome do produto</FieldLabel>
                            <Input
                                id="product-name"
                                placeholder="Ex.: Temaki de salmão"
                                aria-invalid={!!errors.name}
                                aria-describedby={errors.name ? "product-name-error" : undefined}
                                {...form.register("name")}
                            />
                            <FieldError id="product-name-error">{errors.name?.message}</FieldError>
                        </Field>

                        <Controller
                            name="categoryId"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="product-category">Categoria</FieldLabel>
                                    <Select
                                        name={field.name}
                                        value={field.value}
                                        onValueChange={field.onChange}
                                        disabled={isSubmitting}
                                    >
                                        <SelectTrigger
                                            id="product-category"
                                            ref={field.ref}
                                            onBlur={field.onBlur}
                                            aria-invalid={fieldState.invalid}
                                            aria-describedby={
                                                fieldState.error
                                                    ? "product-category-error"
                                                    : undefined
                                            }
                                            className="w-full"
                                        >
                                            <SelectValue placeholder="Selecione uma categoria" />
                                        </SelectTrigger>
                                        <SelectContent position="popper" align="start">
                                            {categories.map((category) => (
                                                <SelectItem key={category.id} value={category.id}>
                                                    {category.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FieldError id="product-category-error">
                                        {fieldState.error?.message}
                                    </FieldError>
                                </Field>
                            )}
                        />

                        <Field data-invalid={!!errors.description}>
                            <FieldLabel htmlFor="product-description">Descrição</FieldLabel>
                            <Textarea
                                id="product-description"
                                placeholder="Descreva o produto"
                                rows={4}
                                aria-invalid={!!errors.description}
                                aria-describedby={
                                    errors.description ? "product-description-error" : undefined
                                }
                                {...form.register("description")}
                            />
                            <FieldError id="product-description-error">
                                {errors.description?.message}
                            </FieldError>
                        </Field>

                        <Controller
                            name="priceInCents"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="product-price">Preço (R$)</FieldLabel>
                                    <Input
                                        id="product-price"
                                        name={field.name}
                                        ref={field.ref}
                                        type="text"
                                        inputMode="decimal"
                                        placeholder="Ex.: 49,90"
                                        value={priceText}
                                        onBlur={field.onBlur}
                                        onChange={(event) => {
                                            const text = event.target.value;
                                            setPriceText(text);
                                            field.onChange(parsePriceToCents(text));
                                        }}
                                        aria-invalid={fieldState.invalid}
                                        aria-describedby={
                                            fieldState.error ? "product-price-error" : undefined
                                        }
                                    />
                                    <FieldError id="product-price-error">
                                        {fieldState.error?.message}
                                    </FieldError>
                                </Field>
                            )}
                        />
                        {product && saveButton}
                    </section>

                    <section className="section-card space-y-4">
                        <h2 className="text-lg font-semibold">Fotografia</h2>
                        <Controller
                            name="image"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <div className="relative grid aspect-video place-items-center overflow-hidden rounded-lg bg-muted/55 md:aspect-[2.8]">
                                        {field.value ? (
                                            <Image
                                                src={field.value}
                                                alt="Prévia da fotografia do produto"
                                                fill
                                                sizes="(min-width: 1024px) 620px, 90vw"
                                                className="object-cover"
                                            />
                                        ) : (
                                            <div className="flex flex-col items-center gap-2 px-4 text-center text-sm text-muted-foreground">
                                                <ImageIcon aria-hidden="true" className="size-6" />
                                                Escolha uma foto para ver a prévia
                                            </div>
                                        )}
                                    </div>
                                    <FieldLabel htmlFor="product-image">Imagem</FieldLabel>
                                    <Select
                                        name={field.name}
                                        value={field.value}
                                        onValueChange={field.onChange}
                                        disabled={isSubmitting}
                                    >
                                        <SelectTrigger
                                            id="product-image"
                                            ref={field.ref}
                                            onBlur={field.onBlur}
                                            aria-invalid={fieldState.invalid}
                                            aria-describedby={
                                                fieldState.error ? "product-image-error" : undefined
                                            }
                                            className="w-full"
                                        >
                                            <SelectValue placeholder="Escolher imagem" />
                                        </SelectTrigger>
                                        <SelectContent position="popper" align="start">
                                            {productImages.map((option) => (
                                                <SelectItem key={option.src} value={option.src}>
                                                    {option.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FieldError id="product-image-error">
                                        {fieldState.error?.message}
                                    </FieldError>
                                </Field>
                            )}
                        />
                    </section>
                </div>

                {product ? (
                    <ProductVisibilityActions mode={mode} product={product} />
                ) : (
                    <section className="section-card space-y-4">
                        <StatusBadge variant="warning">Rascunho</StatusBadge>
                        <h2 className="text-lg font-semibold">Publicação</h2>
                        <p className="text-sm text-muted-foreground">
                            Salve o rascunho para revisar o produto antes de publicar no cardápio.
                        </p>
                        <div className="grid gap-3">
                            {saveButton}
                            <Button asChild variant="outline">
                                <Link href={returnPath}>Cancelar</Link>
                            </Button>
                        </div>
                    </section>
                )}
            </fieldset>
        </form>
    );
}
