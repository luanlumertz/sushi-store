import "server-only";

import sharp from "sharp";
import type { ContextType, Prisma } from "@/generated/prisma/client";
import { getProductPhotoStorage, writeProductPhoto } from "@/lib/product-photo-storage";
import { runSerializableTransaction } from "@/lib/prisma-transaction";
import {
    getProductPhotoFileError,
    getProductPhotoId,
    getProductPhotoPath,
} from "@/rules/product-photo";

const uploadReservationMs = 15 * 60_000;
const maxDemoPhotos = 30;
const allowedFormats = new Set(["jpeg", "png", "webp"]);
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

export class ProductPhotoError extends Error {}

function readPhotoFile(upload: FormData, required: boolean) {
    const [file, ...remaining] = upload.getAll("photo");
    if (file === undefined && !required) return null;
    if (!(file instanceof File)) throw new ProductPhotoError("Escolha uma fotografia.");
    if (remaining.length) throw new ProductPhotoError("Envie apenas uma fotografia.");

    const error = getProductPhotoFileError(file);
    if (error) throw new ProductPhotoError(error);
    return file;
}

function hasImageSignature(bytes: Buffer) {
    return (
        bytes.subarray(0, 8).equals(pngSignature) ||
        (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) ||
        (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP")
    );
}

async function normalizePhoto(file: File) {
    const bytes = Buffer.from(await file.arrayBuffer());
    const message = "Use uma fotografia JPG, PNG ou WebP válida, sem animação.";
    if (!hasImageSignature(bytes)) throw new ProductPhotoError(message);

    try {
        const image = sharp(bytes, { limitInputPixels: 24_000_000 });
        const { format, pages } = await image.metadata();
        if (!format || !allowedFormats.has(format) || (pages ?? 1) > 1) {
            throw new ProductPhotoError(message);
        }

        return await image
            .rotate()
            .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
            .webp({ quality: 82 })
            .toBuffer();
    } catch {
        throw new ProductPhotoError(
            "Não foi possível ler a fotografia. Use JPG, PNG ou WebP, sem animação e com até 24 megapixels.",
        );
    }
}

export async function stageProductPhoto(
    context: Prisma.DataContextWhereUniqueInput,
    type: ContextType,
    upload: FormData,
    required: boolean,
) {
    const file = readPhotoFile(upload, required);
    if (!file) return null;
    const storage = getProductPhotoStorage();
    if (!storage) throw new ProductPhotoError("O armazenamento de fotografias está indisponível.");
    const bytes = await normalizePhoto(file);

    // A reserva permite recolher o arquivo mesmo se o salvamento for interrompido.
    const photo = await runSerializableTransaction(async (tx) => {
        const currentContext = await tx.dataContext.findUnique({
            where: context,
            select: { id: true },
        });
        if (!currentContext) throw new ProductPhotoError("Atualize a página e tente novamente.");
        if (
            type === "DEMO" &&
            (await tx.productPhoto.count({ where: { contextId: currentContext.id } })) >=
                maxDemoPhotos
        ) {
            throw new ProductPhotoError("Esta sessão Demo atingiu o limite de 30 fotografias.");
        }
        return tx.productPhoto.create({
            data: {
                contextId: currentContext.id,
                storage,
                cleanupAfter: new Date(Date.now() + uploadReservationMs),
            },
            select: { id: true },
        });
    });

    try {
        await writeProductPhoto(photo.id, storage, bytes);
    } catch {
        console.error("Falha ao armazenar fotografia de produto.", photo.id);
        throw new ProductPhotoError("Não foi possível enviar a fotografia. Tente novamente.");
    }
    return photo.id;
}

export async function attachProductPhoto(
    tx: Prisma.TransactionClient,
    id: string,
    contextId: string,
) {
    const now = new Date();
    const attached = await tx.productPhoto.updateMany({
        where: { id, contextId, readyAt: null, cleanupAfter: { gt: now } },
        data: { readyAt: now, cleanupAfter: null },
    });
    if (attached.count !== 1) throw new ProductPhotoError("Envie a fotografia novamente.");
    return getProductPhotoPath(id);
}

export async function scheduleReplacedProductPhotoCleanup(
    tx: Prisma.TransactionClient,
    path: string,
    contextId: string,
) {
    const id = getProductPhotoId(path);
    if (!id) return;
    // Um checkout em andamento pode ter lido a foto anterior para o pedido.
    await tx.productPhoto.updateMany({
        where: { id, contextId },
        data: { cleanupAfter: new Date(Date.now() + uploadReservationMs) },
    });
}
