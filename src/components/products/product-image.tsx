import Image from "next/image";
import type { ComponentProps } from "react";
import { getProductPhotoId } from "@/rules/product-photo";

export function ProductImage(props: ComponentProps<typeof Image>) {
    const { src } = props;
    const unoptimized =
        typeof src === "string" && (src.startsWith("blob:") || !!getProductPhotoId(src));
    return <Image {...props} unoptimized={unoptimized} />;
}
