import { products } from "@/data/defaults/products";

export const productImages = products.map((product) => ({
    label: product.name,
    src: product.image,
}));
