import z from "zod";
import { STORE_CONTEXT_ID } from "@/data/store-context";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { getCurrentStoreAdmin } from "@/lib/auth/store-admin-session";
import { readProductPhoto } from "@/lib/product-photo-storage";
import { getProductPhotoPath } from "@/rules/product-photo";

type Context = { params: Promise<{ photoId: string }> };

export async function GET(_request: Request, { params }: Context) {
    const id = z.uuid().safeParse((await params).photoId);
    const notFound = () =>
        new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
    if (!id.success) return notFound();

    const { prisma } = await import("@/lib/prisma");
    const photo = await prisma.productPhoto.findUnique({
        where: { id: id.data, readyAt: { not: null } },
        select: { id: true, contextId: true, storage: true },
    });
    if (!photo?.contextId) return notFound();

    if (photo.contextId === STORE_CONTEXT_ID) {
        const publishedProduct = await prisma.product.findFirst({
            where: {
                contextId: STORE_CONTEXT_ID,
                image: getProductPhotoPath(photo.id),
                status: "PUBLISHED",
            },
            select: { id: true },
        });
        if (!publishedProduct && !(await getCurrentStoreAdmin())) return notFound();
    } else {
        const session = await getCurrentDemoSession();
        if (session?.contextId !== photo.contextId) return notFound();
    }

    try {
        const body = await readProductPhoto(photo.id, photo.storage);
        if (!body) return notFound();
        return new Response(body, {
            headers: {
                "Content-Type": "image/webp",
                "X-Content-Type-Options": "nosniff",
                "Cache-Control": "private, no-store",
            },
        });
    } catch {
        console.error("Falha ao ler fotografia de produto.", photo.id);
        return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
}
