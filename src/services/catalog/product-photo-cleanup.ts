import "server-only";

import { deleteProductPhotoFiles } from "@/lib/product-photo-storage";
import { getProductPhotoPath } from "@/rules/product-photo";

export async function cleanupUnusedProductPhotos() {
    const { prisma } = await import("@/lib/prisma");
    const photos = await prisma.productPhoto.findMany({
        where: {
            OR: [
                { cleanupAfter: { lte: new Date() } },
                { contextId: null, readyAt: { not: null } },
            ],
        },
        orderBy: { createdAt: "asc" },
        take: 100,
        select: { id: true, contextId: true, storage: true },
    });
    if (photos.length === 0) return { deleted: 0 };

    const paths = photos.map(({ id }) => getProductPhotoPath(id));
    const snapshots = await prisma.orderItem.findMany({
        where: { productImage: { in: paths } },
        distinct: ["productImage"],
        select: { productImage: true },
    });
    const retainedPaths = new Set(snapshots.map(({ productImage }) => productImage));
    const retainedIds = photos
        .filter(({ id, contextId }) => contextId && retainedPaths.has(getProductPhotoPath(id)))
        .map(({ id }) => id);
    const retained = new Set(retainedIds);

    if (retained.size) {
        await prisma.productPhoto.updateMany({
            where: { id: { in: retainedIds }, contextId: { not: null } },
            data: { cleanupAfter: null },
        });
    }

    let deleted = 0;
    for (const storage of ["LOCAL", "BLOB"] as const) {
        const ids = photos
            .filter((photo) => photo.storage === storage && !retained.has(photo.id))
            .map(({ id }) => id);
        if (!ids.length) continue;
        await deleteProductPhotoFiles(ids, storage);
        const result = await prisma.productPhoto.deleteMany({ where: { id: { in: ids } } });
        deleted += result.count;
    }
    return { deleted };
}
