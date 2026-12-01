/*
  Warnings:

  - A unique constraint covering the columns `[id,orderId,contextId]` on the table `OrderCancellationRequest` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[id,orderId,contextId]` on the table `Payment` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "RefundStatus" AS ENUM ('PENDING', 'REQUIRES_ACTION', 'SUCCEEDED', 'FAILED', 'CANCELED');

-- CreateTable
CREATE TABLE "Refund" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "contextId" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "cancellationRequestId" TEXT NOT NULL,
    "attemptNumber" INTEGER NOT NULL,
    "status" "RefundStatus" NOT NULL DEFAULT 'PENDING',
    "amountInCents" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'brl',
    "livemode" BOOLEAN NOT NULL DEFAULT false,
    "refundParams" JSONB NOT NULL,
    "stripeRefundId" TEXT,
    "stripePaymentIntentId" TEXT NOT NULL,
    "failureReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "processedAt" TIMESTAMP(3),

    CONSTRAINT "Refund_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Refund_stripeRefundId_key" ON "Refund"("stripeRefundId");

-- CreateIndex
CREATE INDEX "Refund_contextId_status_createdAt_idx" ON "Refund"("contextId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "Refund_cancellationRequestId_contextId_idx" ON "Refund"("cancellationRequestId", "contextId");

-- CreateIndex
CREATE UNIQUE INDEX "Refund_id_contextId_key" ON "Refund"("id", "contextId");

-- CreateIndex
CREATE UNIQUE INDEX "Refund_paymentId_attemptNumber_key" ON "Refund"("paymentId", "attemptNumber");

-- CreateIndex
CREATE UNIQUE INDEX "OrderCancellationRequest_id_orderId_contextId_key" ON "OrderCancellationRequest"("id", "orderId", "contextId");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_id_orderId_contextId_key" ON "Payment"("id", "orderId", "contextId");

-- AddForeignKey
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_paymentId_orderId_contextId_fkey" FOREIGN KEY ("paymentId", "orderId", "contextId") REFERENCES "Payment"("id", "orderId", "contextId") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_cancellationRequestId_orderId_contextId_fkey" FOREIGN KEY ("cancellationRequestId", "orderId", "contextId") REFERENCES "OrderCancellationRequest"("id", "orderId", "contextId") ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "Refund"
ADD CONSTRAINT "Refund_amount_and_attempt_check"
CHECK (
    "amountInCents" > 0
    AND "attemptNumber" > 0
);

-- Impede outra tentativa ativa ou bem-sucedida para o mesmo pagamento.
CREATE UNIQUE INDEX "Refund_one_active_or_succeeded_per_payment_key"
ON "Refund" ("paymentId", "contextId")
WHERE "status" IN ('PENDING', 'REQUIRES_ACTION', 'SUCCEEDED');
