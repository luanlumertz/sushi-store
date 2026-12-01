-- CreateEnum
CREATE TYPE "CancellationRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "OrderCancellationRequest" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "contextId" TEXT NOT NULL,
    "status" "CancellationRequestStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "decidedAt" TIMESTAMP(3),

    CONSTRAINT "OrderCancellationRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OrderCancellationRequest_orderId_contextId_status_idx" ON "OrderCancellationRequest"("orderId", "contextId", "status");

-- CreateIndex
CREATE INDEX "OrderCancellationRequest_contextId_status_createdAt_idx" ON "OrderCancellationRequest"("contextId", "status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "OrderCancellationRequest_id_contextId_key" ON "OrderCancellationRequest"("id", "contextId");

-- AddForeignKey
ALTER TABLE "OrderCancellationRequest" ADD CONSTRAINT "OrderCancellationRequest_orderId_contextId_fkey" FOREIGN KEY ("orderId", "contextId") REFERENCES "Order"("id", "contextId") ON DELETE CASCADE ON UPDATE CASCADE;

-- Permite apenas uma solicitação pendente por pedido.
CREATE UNIQUE INDEX "OrderCancellationRequest_one_pending_per_order_key"
ON "OrderCancellationRequest" ("orderId", "contextId")
WHERE "status" = 'PENDING';
