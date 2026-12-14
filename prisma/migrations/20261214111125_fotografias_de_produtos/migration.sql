CREATE TYPE "ProductPhotoStorage" AS ENUM ('LOCAL', 'BLOB');

CREATE TABLE "ProductPhoto" (
    "id" TEXT NOT NULL,
    "contextId" TEXT,
    "storage" "ProductPhotoStorage" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readyAt" TIMESTAMP(3),
    "cleanupAfter" TIMESTAMP(3),

    CONSTRAINT "ProductPhoto_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ProductPhoto_contextId_idx" ON "ProductPhoto"("contextId");
CREATE INDEX "ProductPhoto_cleanupAfter_idx" ON "ProductPhoto"("cleanupAfter");
CREATE INDEX "Product_contextId_image_idx" ON "Product"("contextId", "image");
CREATE INDEX "OrderItem_productImage_idx" ON "OrderItem"("productImage");

ALTER TABLE "ProductPhoto" ADD CONSTRAINT "ProductPhoto_contextId_fkey" FOREIGN KEY ("contextId") REFERENCES "DataContext"("id") ON DELETE SET NULL ON UPDATE CASCADE;
