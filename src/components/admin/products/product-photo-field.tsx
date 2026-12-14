"use client";

import { ImageIcon, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ProductImage } from "@/components/products/product-image";
import { Button } from "@/components/ui/button";
import { Field, FieldError } from "@/components/ui/field";
import { getProductPhotoFileError, PRODUCT_PHOTO_ACCEPT } from "@/rules/product-photo";
import { cn } from "@/utils/cn";

type Props = {
    currentImage?: string;
    file: File | null;
    error: string | null;
    disabled: boolean;
    onFileChange: (file: File | null) => void;
    onError: (error: string | null) => void;
};

export function ProductPhotoField({
    currentImage,
    file,
    error,
    disabled,
    onFileChange,
    onError,
}: Props) {
    const input = useRef<HTMLInputElement>(null);
    const dragDepth = useRef(0);
    const [isDragging, setIsDragging] = useState(false);
    const [preview, setPreview] = useState<string>();

    useEffect(() => {
        if (!file) return;
        const url = URL.createObjectURL(file);
        // A prévia só existe nesta aba e pode ser liberada assim que a seleção mudar.
        const image = new window.Image();
        image.src = url;
        image.decode().then(
            () => {
                if (image.src) setPreview(url);
            },
            () => {
                if (image.src) setPreview(undefined);
            },
        );
        return () => {
            image.removeAttribute("src");
            URL.revokeObjectURL(url);
        };
    }, [file]);

    const source = (file && preview) || currentImage;

    function selectFiles(files: FileList | null) {
        if (disabled || !files?.length) return;
        if (files.length !== 1) {
            onError("Escolha apenas uma fotografia.");
            return;
        }
        const nextFile = files[0];
        const message = getProductPhotoFileError(nextFile);
        onError(message);
        if (message) return;
        setPreview(undefined);
        onFileChange(nextFile);
    }

    return (
        <section className="section-card space-y-4">
            <h2 className="text-lg font-semibold">Fotografia</h2>
            <Field data-invalid={!!error}>
                <div
                    className={cn(
                        "relative grid aspect-video place-items-center overflow-hidden rounded-lg border border-dashed border-border bg-muted/55 md:aspect-[2.8]",
                        isDragging && "border-primary ring-2 ring-primary/20",
                    )}
                    onDragEnter={(event) => {
                        if (!event.dataTransfer.types.includes("Files")) return;
                        event.preventDefault();
                        if (disabled) return;
                        dragDepth.current++;
                        setIsDragging(true);
                    }}
                    onDragOver={(event) => {
                        event.preventDefault();
                        event.dataTransfer.dropEffect = disabled ? "none" : "copy";
                    }}
                    onDragLeave={(event) => {
                        if (!event.dataTransfer.types.includes("Files")) return;
                        dragDepth.current = Math.max(0, dragDepth.current - 1);
                        if (!dragDepth.current) setIsDragging(false);
                    }}
                    onDrop={(event) => {
                        event.preventDefault();
                        dragDepth.current = 0;
                        setIsDragging(false);
                        selectFiles(event.dataTransfer.files);
                    }}
                >
                    {source && (
                        <ProductImage
                            src={source}
                            alt="Prévia da fotografia do produto"
                            fill
                            sizes="(min-width: 1024px) 620px, 90vw"
                            className="pointer-events-none object-cover"
                        />
                    )}
                    {(!source || isDragging) && (
                        <div
                            className={cn(
                                "pointer-events-none z-10 flex flex-col items-center gap-2 px-4 text-center text-sm text-muted-foreground",
                                isDragging &&
                                    "absolute inset-0 justify-center bg-muted/95 text-foreground",
                            )}
                        >
                            <ImageIcon aria-hidden="true" className="size-6" />
                            {isDragging
                                ? "Solte a foto aqui"
                                : "Arraste uma foto aqui para ver a prévia"}
                        </div>
                    )}
                </div>
                <input
                    ref={input}
                    type="file"
                    accept={PRODUCT_PHOTO_ACCEPT}
                    aria-label="Fotografia do produto"
                    hidden
                    onChange={(event) => {
                        selectFiles(event.currentTarget.files);
                        event.currentTarget.value = "";
                    }}
                />
                <div className="flex flex-wrap items-center gap-3">
                    <Button
                        type="button"
                        variant="outline"
                        aria-describedby={error ? "product-photo-error" : "product-photo-formats"}
                        onClick={() => input.current?.click()}
                    >
                        <Upload aria-hidden="true" />
                        Fazer upload de imagem
                    </Button>
                    {file && (
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => {
                                setPreview(undefined);
                                onFileChange(null);
                                onError(null);
                            }}
                        >
                            {currentImage ? "Manter foto atual" : "Remover seleção"}
                        </Button>
                    )}
                </div>
                <p id="product-photo-formats" className="text-xs text-muted-foreground">
                    Uma imagem JPG, PNG ou WebP de até 3 MB.
                </p>
                <FieldError id="product-photo-error">{error}</FieldError>
            </Field>
        </section>
    );
}
