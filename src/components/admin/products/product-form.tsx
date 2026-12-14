"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ProductPhotoField } from "@/components/admin/products/product-photo-field";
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
import type { ProductStatus } from "@/generated/prisma/enums";
import { useFormChanges } from "@/hooks/use-form-changes";
import { type ProductInput, type ProductSaveResult, productInputSchema } from "@/schemas/product";
import type { Category } from "@/types/category";
import { parsePriceToCents } from "@/utils/parse-price-to-cents";

type Props = {
    mode: "STORE" | "DEMO";
    categories: Category[];
    product?: ProductInput & {
        id: string;
        image: string;
        status: ProductStatus;
        isAvailable: boolean;
    };
    saveAction: (data: ProductInput, upload: FormData) => Promise<ProductSaveResult>;
    returnPath: string;
};

export function ProductForm({ mode, categories, product, saveAction, returnPath }: Props) {
    const router = useRouter();
    const [priceText, setPriceText] = useState(() =>
        product ? (product.priceInCents / 100).toFixed(2).replace(".", ",") : "",
    );
    const [photo, setPhoto] = useState<File | null>(null);
    const [photoError, setPhotoError] = useState<string | null>(null);
    const form = useForm<ProductInput>({
        resolver: zodResolver(productInputSchema),
        defaultValues: {
            name: product?.name ?? "",
            description: product?.description ?? "",
            categoryId: product?.categoryId ?? "",
            priceInCents: product?.priceInCents ?? Number.NaN,
        },
    });
    const formHasChanges = useFormChanges(form, productInputSchema);
    const hasChanges = formHasChanges || !!photo;
    const { errors, isSubmitting } = form.formState;

    async function onSubmit(values: ProductInput) {
        if (product && !hasChanges) return;
        if (!product && !photo) {
            setPhotoError("Escolha uma fotografia.");
            return;
        }
        try {
            const upload = new FormData();
            if (photo) upload.append("photo", photo);
            const result = await saveAction(values, upload);
            if (!result.ok) {
                setPhotoError(result.message);
                return;
            }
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

                    <ProductPhotoField
                        currentImage={product?.image}
                        file={photo}
                        error={photoError}
                        disabled={isSubmitting}
                        onFileChange={setPhoto}
                        onError={setPhotoError}
                    />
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
