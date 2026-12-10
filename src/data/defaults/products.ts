export type SeedProduct = {
    id: number;
    category: string;
    name: string;
    description: string;
    image: string;
    price: number;
};

// Dados iniciais para o seed da Loja e a criação de Demos. Preços em reais.
export const products: SeedProduct[] = [
    {
        id: 1,
        category: "sushi",
        name: "Uramaki Camarão e Wakame",
        description:
            "8 peças de uramaki com camarão, salada de algas wakame e gergelim, finalizadas com molho tarê.",
        image: "/images/sushi/sushi1.png",
        price: 34.9,
    },
    {
        id: 2,
        category: "sushi",
        name: "Uramaki Rainbow",
        description:
            "8 peças com kani, pepino e abacate, cobertas com uma seleção de salmão, atum, peixe branco e camarão.",
        image: "/images/sushi/sushi2.png",
        price: 42.9,
    },
    {
        id: 3,
        category: "sushi",
        name: "Futomaki Califórnia",
        description:
            "8 peças de sushi envoltas em nori, com arroz japonês, kani, manga, pepino e abacate. Uma combinação leve e colorida.",
        image: "/images/sushi/sushi3.png",
        price: 29.9,
    },
    {
        id: 4,
        category: "sushi",
        name: "Uramaki Salmão com Limão",
        description:
            "8 peças com camarão empanado e pepino, cobertas com salmão, lâminas de limão e ovas para um toque cítrico.",
        image: "/images/sushi/sushi4.png",
        price: 44.9,
    },
    {
        id: 5,
        category: "sushi",
        name: "Uramaki Salmão Especial",
        description:
            "8 peças de uramaki com salmão grelhado e cream cheese, envolvidas por fatias de salmão fresco.",
        image: "/images/sushi/sushi5.png",
        price: 38.9,
    },
    {
        id: 6,
        category: "sushi",
        name: "Uramaki Atum Duplo",
        description:
            "8 peças com cubos de atum e abacate no recheio, cobertas com lâminas de atum fresco.",
        image: "/images/sushi/sushi6.png",
        price: 41.9,
    },
    {
        id: 7,
        category: "sushi",
        name: "Hossomaki de Atum",
        description:
            "8 peças do clássico sushi de arroz japonês e atum fresco, envoltas em uma camada de alga nori.",
        image: "/images/sushi/sushi7.png",
        price: 24.9,
    },
    {
        id: 8,
        category: "sushi",
        name: "Uramaki Salmão Spicy",
        description:
            "8 peças recheadas com salmão picado e maionese levemente picante, finalizadas com ovas.",
        image: "/images/sushi/sushi8.png",
        price: 35.9,
    },
    {
        id: 9,
        category: "sushi",
        name: "Uramaki Califórnia",
        description:
            "8 peças com kani, abacate e pepino, arroz por fora e uma cobertura delicada de gergelim.",
        image: "/images/sushi/sushi9.png",
        price: 28.9,
    },
    {
        id: 11,
        category: "temaki",
        name: "Temaki Salmão e Cebolinha",
        description:
            "1 temaki de alga nori com arroz japonês, cubos de salmão fresco e cebolinha. Preparado na hora.",
        image: "/images/temaki/temaki1.png",
        price: 29.9,
    },
    {
        id: 12,
        category: "temaki",
        name: "Temaki Atum e Cebolinha",
        description:
            "1 temaki recheado com arroz japonês, cubos de atum fresco e cebolinha, envolto em alga nori.",
        image: "/images/temaki/temaki2.png",
        price: 31.9,
    },
    {
        id: 13,
        category: "temaki",
        name: "Temaki Salmão com Shimeji",
        description:
            "1 temaki com salmão, arroz japonês e shimeji salteado na manteiga com shoyu, finalizado com cebolinha.",
        image: "/images/temaki/temaki3.png",
        price: 34.9,
    },
    {
        id: 14,
        category: "temaki",
        name: "Temaki Camarão Empanado",
        description:
            "1 temaki com camarões empanados, arroz japonês e cream cheese. Finalizado com cebolinha para equilibrar a crocância.",
        image: "/images/temaki/temaki4.png",
        price: 36.9,
    },
    {
        id: 15,
        category: "temaki",
        name: "Temaki Frango Crocante",
        description:
            "1 temaki com tiras de frango empanado, arroz japonês, molho tarê, gergelim e cebolinha.",
        image: "/images/temaki/temaki5.png",
        price: 26.9,
    },
    {
        id: 16,
        category: "temaki",
        name: "Temaki Salmão Grelhado",
        description:
            "1 temaki de salmão grelhado desfiado com arroz japonês, flocos crocantes, molho tarê e cebolinha.",
        image: "/images/temaki/temaki6.png",
        price: 28.9,
    },
    {
        id: 17,
        category: "temaki",
        name: "Temaki Shimeji",
        description:
            "1 temaki com arroz japonês e shimeji salteado na manteiga com shoyu, finalizado com cebolinha.",
        image: "/images/temaki/temaki7.png",
        price: 24.9,
    },
    {
        id: 18,
        category: "temaki",
        name: "Temaki Shimeji Cremoso",
        description:
            "1 temaki com arroz japonês, shimeji salteado, cream cheese e cebolinha. Uma versão cremosa do clássico de cogumelos.",
        image: "/images/temaki/temaki8.png",
        price: 27.9,
    },
    {
        id: 19,
        category: "temaki",
        name: "Temaki Salmão Cremoso",
        description:
            "1 temaki com lascas de salmão grelhado, cream cheese, arroz japonês e cebolinha, envolto em alga nori.",
        image: "/images/temaki/temaki9.png",
        price: 32.9,
    },
    {
        id: 21,
        category: "pack",
        name: "Barca Fuji — 40 Peças",
        description:
            "40 peças entre sashimis de salmão, niguiris e makis variados com salmão, kani e pepino. Uma seleção para compartilhar a dois.",
        image: "/images/combo/combo1.png",
        price: 139.9,
    },
    {
        id: 22,
        category: "pack",
        name: "Combinado Salmão — 24 Peças",
        description:
            "24 peças que reúnem sashimis, niguiris, hossomakis e uramakis de salmão. Uma seleção para quem aprecia o peixe fresco.",
        image: "/images/combo/combo2.png",
        price: 89.9,
    },
    {
        id: 23,
        category: "pack",
        name: "Combinado Essencial — 16 Peças",
        description:
            "16 peças entre hossomakis de salmão e pepino, uramakis e niguiris de salmão e atum. Uma porção individual variada.",
        image: "/images/combo/combo3.png",
        price: 64.9,
    },
    {
        id: 24,
        category: "pack",
        name: "Combinado Maçaricado — 24 Peças",
        description:
            "24 peças com sashimis de salmão, hossomakis, gunkans cremosos e niguiris de salmão maçaricado. Finalização com tarê e cebolinha.",
        image: "/images/combo/combo4.png",
        price: 109.9,
    },
    {
        id: 25,
        category: "pack",
        name: "Barca do Chef — 48 Peças",
        description:
            "48 peças entre sashimis, niguiris, makis e uramakis variados de salmão, atum e camarão. Uma barca generosa para compartilhar.",
        image: "/images/combo/combo5.png",
        price: 169.9,
    },
    {
        id: 26,
        category: "pack",
        name: "Trio de Uramakis — 20 Peças",
        description:
            "20 peças que combinam uramaki Califórnia, uramaki coberto com salmão e hot roll crocante, servidos com gergelim.",
        image: "/images/combo/combo6.png",
        price: 74.9,
    },
    {
        id: 27,
        category: "pack",
        name: "Combinado Sakura — 32 Peças",
        description:
            "32 peças de uramakis especiais com salmão, camarão e abacate, além de gunkans de cream cheese com geleia de pimenta.",
        image: "/images/combo/combo7.png",
        price: 129.9,
    },
    {
        id: 28,
        category: "pack",
        name: "Festival da Casa — 48 Peças",
        description:
            "48 peças entre niguiris de peixes variados, hossomakis e uramakis coloridos com salmão, atum, camarão e abacate.",
        image: "/images/combo/combo8.png",
        price: 189.9,
    },
    {
        id: 29,
        category: "pack",
        name: "Combinado Celebração — 40 Peças",
        description:
            "40 peças com sashimis de salmão, uramakis especiais, gunkans cremosos e hot rolls. Uma seleção de sabores e texturas para dividir.",
        image: "/images/combo/combo9.png",
        price: 159.9,
    },
    {
        id: 31,
        category: "beverage",
        name: "Refrigerante de Laranja — 200 ml",
        description:
            "Refrigerante de laranja em lata de 200 ml. Servido gelado para acompanhar o seu pedido.",
        image: "/images/bebidas/bebida1.png",
        price: 6.5,
    },
    {
        id: 32,
        category: "beverage",
        name: "Água com Gás — 200 ml",
        description:
            "Água com gás em lata de 200 ml. Uma opção leve e refrescante, servida gelada.",
        image: "/images/bebidas/bebida2.png",
        price: 4.5,
    },
    {
        id: 33,
        category: "beverage",
        name: "Refrigerante de Uva — 200 ml",
        description:
            "Refrigerante de uva em lata de 200 ml. Servido gelado, com sabor frutado e marcante.",
        image: "/images/bebidas/bebida3.png",
        price: 6.5,
    },
    {
        id: 34,
        category: "beverage",
        name: "H2OH! Limão — 200 ml",
        description:
            "Bebida levemente gaseificada sabor limão em lata de 200 ml. Servida gelada para acompanhar o cardápio.",
        image: "/images/bebidas/bebida4.png",
        price: 7,
    },
    {
        id: 35,
        category: "beverage",
        name: "Refrigerante de Limão — 200 ml",
        description:
            "Refrigerante de limão em lata de 200 ml. Uma opção cítrica e refrescante, servida gelada.",
        image: "/images/bebidas/bebida5.png",
        price: 6.5,
    },
    {
        id: 36,
        category: "beverage",
        name: "Coca-Cola sem Açúcar — 200 ml",
        description: "Coca-Cola sem açúcar em lata de 200 ml. O sabor clássico, servido gelado.",
        image: "/images/bebidas/bebida6.png",
        price: 6.5,
    },
    {
        id: 37,
        category: "beverage",
        name: "Suco de Cenoura — 400 ml",
        description:
            "Suco de cenoura preparado na hora, servido gelado em copo de 400 ml. Uma opção suave e naturalmente adocicada.",
        image: "/images/bebidas/bebida7.png",
        price: 10.9,
    },
    {
        id: 38,
        category: "beverage",
        name: "Suco de Laranja — 400 ml",
        description:
            "Suco de laranja preparado na hora, servido gelado em copo de 400 ml. Refrescante para acompanhar sushis e temakis.",
        image: "/images/bebidas/bebida8.png",
        price: 11.9,
    },
    {
        id: 39,
        category: "beverage",
        name: "Suco de Melancia — 400 ml",
        description:
            "Suco de melancia preparado na hora, servido gelado em copo de 400 ml. Uma opção leve com o frescor da fruta.",
        image: "/images/bebidas/bebida9.png",
        price: 10.9,
    },
];
