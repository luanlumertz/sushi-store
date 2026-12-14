import "server-only";

import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { del, get, put } from "@vercel/blob";
import type { ProductPhotoStorage } from "@/generated/prisma/enums";

const localDirectory = join(process.cwd(), ".product-photos");

export function getProductPhotoStorage(): ProductPhotoStorage | null {
    if (process.env.BLOB_READ_WRITE_TOKEN) return "BLOB";
    return process.env.NODE_ENV === "development" ? "LOCAL" : null;
}

function blobOptions() {
    const token = process.env.BLOB_READ_WRITE_TOKEN;
    if (!token) throw new Error("Armazenamento de fotografias não configurado.");
    return { token };
}

export async function writeProductPhoto(id: string, storage: ProductPhotoStorage, bytes: Buffer) {
    if (storage === "LOCAL") {
        await mkdir(localDirectory, { recursive: true });
        await writeFile(join(localDirectory, `${id}.webp`), bytes, { flag: "wx" });
        return;
    }

    await put(`product-photos/${id}.webp`, bytes, {
        ...blobOptions(),
        access: "private",
        contentType: "image/webp",
        addRandomSuffix: false,
        abortSignal: AbortSignal.timeout(20_000),
    });
}

export async function readProductPhoto(
    id: string,
    storage: ProductPhotoStorage,
): Promise<BodyInit | null> {
    if (storage === "BLOB") {
        const result = await get(`product-photos/${id}.webp`, {
            ...blobOptions(),
            access: "private",
        });
        return result?.statusCode === 200 ? result.stream : null;
    }

    try {
        return new Uint8Array(await readFile(join(localDirectory, `${id}.webp`)));
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
    }
}

export async function deleteProductPhotoFiles(ids: string[], storage: ProductPhotoStorage) {
    if (ids.length === 0) return;

    if (storage === "LOCAL") {
        await Promise.all(ids.map((id) => rm(join(localDirectory, `${id}.webp`), { force: true })));
        return;
    }

    await del(
        ids.map((id) => `product-photos/${id}.webp`),
        { ...blobOptions(), abortSignal: AbortSignal.timeout(20_000) },
    );
}
