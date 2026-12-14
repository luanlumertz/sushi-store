export const PRODUCT_PHOTO_ACCEPT = "image/jpeg,image/png,image/webp";
const supportedTypes = new Set(PRODUCT_PHOTO_ACCEPT.split(","));
const maxBytes = 3 * 1024 * 1024;
const photoPathPrefix = "/api/product-photos/";
const photoPathPattern = /^\/api\/product-photos\/[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;

export function getProductPhotoPath(id: string) {
    return `${photoPathPrefix}${id}`;
}

export function getProductPhotoId(path: string) {
    return photoPathPattern.test(path) ? path.slice(photoPathPrefix.length) : null;
}

export function getProductPhotoFileError(file: File): string | null {
    if (file.size === 0) return "Escolha uma imagem que contenha dados.";
    if (file.size > maxBytes) return "A fotografia deve ter até 3 MB.";
    if (file.type && !supportedTypes.has(file.type)) return "Escolha uma imagem JPG, PNG ou WebP.";
    if (!file.type && !/\.(jpe?g|png|webp)$/i.test(file.name)) {
        return "Escolha uma imagem JPG, PNG ou WebP.";
    }
    return null;
}
