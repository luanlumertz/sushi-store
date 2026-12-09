export type Product = {
    id: string;
    priceInCents: number;
    category: string;
    name: string;
    image: string;
};

export type ProductDetails = Product & {
    contextId: string;
    description: string;
    categoryName: string;
    isAvailable: boolean;
};
