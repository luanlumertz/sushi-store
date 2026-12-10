import dotenv from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "@/generated/prisma/client";
import { products, type SeedProduct } from "@/data/defaults/products";
import { STORE_CONTEXT_ID } from "@/data/store-context";

dotenv.config({ quiet: true });

class CatalogRefreshError extends Error {}

function getLegacyContent(product: SeedProduct) {
    if (product.id >= 1 && product.id <= 9 && product.category === "sushi") {
        return { name: `Sushi ${product.id}`, priceInCents: 4900 };
    }
    if (product.id >= 21 && product.id <= 29 && product.category === "pack") {
        return { name: `Combo ${product.id - 20}`, priceInCents: 8100 };
    }
    return null;
}

async function buildPlan(db: Prisma.TransactionClient) {
    const context = await db.dataContext.findUnique({
        where: { id_type: { id: STORE_CONTEXT_ID, type: "STORE" } },
        select: { id: true },
    });
    if (!context)
        throw new CatalogRefreshError("Inicialize a Loja com npx prisma db seed primeiro.");

    const [categories, currentProducts] = await Promise.all([
        db.category.findMany({ select: { id: true, slug: true } }),
        db.product.findMany({ where: { contextId: STORE_CONTEXT_ID } }),
    ]);
    const creates: Prisma.ProductCreateManyInput[] = [];
    const updates: {
        current: (typeof currentProducts)[number];
        data: Pick<Prisma.ProductUpdateManyMutationInput, "name" | "description" | "priceInCents">;
        name: string;
    }[] = [];
    const preserved: string[] = [];
    let unchanged = 0;

    for (const product of products) {
        const category = categories.find((item) => item.slug === product.category);
        if (!category) throw new CatalogRefreshError(`Categoria ausente: ${product.category}.`);

        const id = `10000000-0000-4000-8000-${String(product.id).padStart(12, "0")}`;
        const current = currentProducts.find((item) => item.id === id);
        const priceInCents = Math.round(product.price * 100);
        const data = { name: product.name, description: product.description, priceInCents };

        if (!current) {
            creates.push({
                id,
                contextId: STORE_CONTEXT_ID,
                categoryId: category.id,
                image: product.image,
                ...data,
                status: "PUBLISHED",
                isAvailable: true,
            });
            continue;
        }

        if (
            current.name === data.name &&
            current.description === data.description &&
            current.priceInCents === data.priceInCents &&
            current.image === product.image &&
            current.categoryId === category.id
        ) {
            unchanged++;
            continue;
        }

        const legacy = getLegacyContent(product);
        if (
            legacy &&
            current.name === legacy.name &&
            current.description === `${legacy.name} do catálogo inicial da Sushi Store.` &&
            current.priceInCents === legacy.priceInCents &&
            current.image === product.image &&
            current.categoryId === category.id
        ) {
            updates.push({ current, data, name: product.name });
        } else {
            preserved.push(current.name);
        }
    }

    return { creates, updates, preserved, unchanged };
}

function printPlan(plan: Awaited<ReturnType<typeof buildPlan>>) {
    console.log(
        `Criar: ${plan.creates.length} | Atualizar: ${plan.updates.length} | Já atualizados: ${plan.unchanged} | Personalizados preservados: ${plan.preserved.length}`,
    );
    for (const product of plan.creates) console.log(`Criar: ${product.name}`);
    for (const { current, name } of plan.updates)
        console.log(`Atualizar: ${current.name} -> ${name}`);
    for (const name of plan.preserved) console.log(`Preservar edição administrativa: ${name}`);
}

async function applyRefresh(prisma: PrismaClient) {
    for (let attempt = 1; ; attempt++) {
        try {
            return await prisma.$transaction(
                async (tx) => {
                    const plan = await buildPlan(tx);
                    if (plan.creates.length > 0)
                        await tx.product.createMany({ data: plan.creates });

                    for (const { current, data } of plan.updates) {
                        // Preserva IDs, disponibilidade e publicação; não altera pedidos nem Demos.
                        const result = await tx.product.updateMany({
                            where: {
                                id: current.id,
                                contextId: STORE_CONTEXT_ID,
                                updatedAt: current.updatedAt,
                            },
                            data,
                        });
                        if (result.count !== 1) {
                            throw new CatalogRefreshError(
                                "O catálogo mudou durante a atualização. Execute novamente.",
                            );
                        }
                    }
                    return plan;
                },
                { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
            );
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === "P2034" &&
                attempt < 3
            )
                continue;
            throw error;
        }
    }
}

async function main() {
    const args = process.argv.slice(2);
    if (args.length > 1 || (args.length === 1 && !["--target", "--apply"].includes(args[0]))) {
        throw new CatalogRefreshError(
            "Use npm run catalog:refresh para escolher o banco e revisar a atualização.",
        );
    }
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new CatalogRefreshError("DATABASE_URL não configurada.");
    let target: URL;
    try {
        target = new URL(connectionString);
    } catch {
        throw new CatalogRefreshError("DATABASE_URL inválida.");
    }
    if (
        !["postgres:", "postgresql:"].includes(target.protocol) ||
        !target.hostname ||
        target.pathname.length <= 1
    ) {
        throw new CatalogRefreshError("Informe uma URL PostgreSQL com host e nome do banco.");
    }
    if (args[0] === "--target") {
        console.log(
            JSON.stringify({
                host: target.hostname,
                port: target.port || "5432",
                database: decodeURIComponent(target.pathname.slice(1)),
            }),
        );
        return;
    }

    const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
    try {
        if (args[0] === "--apply") {
            printPlan(await applyRefresh(prisma));
            console.log(
                "Atualização pontual concluída. O catálogo da Loja continua independente dos dados iniciais.",
            );
        } else {
            printPlan(await buildPlan(prisma));
            console.log("Somente conferência: nenhum dado foi alterado.");
        }
    } finally {
        await prisma.$disconnect();
    }
}

main().catch((error: unknown) => {
    console.error(
        error instanceof CatalogRefreshError
            ? error.message
            : "Não foi possível atualizar o catálogo. Confira a conexão e as migrations do banco escolhido.",
    );
    process.exitCode = 1;
});
