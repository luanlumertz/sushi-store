-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "userId" TEXT;

-- CreateIndex
CREATE INDEX "Order_userId_contextId_createdAt_idx" ON "Order"("userId", "contextId", "createdAt");

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_userId_contextId_fkey" FOREIGN KEY ("userId", "contextId") REFERENCES "User"("id", "contextId") ON DELETE NO ACTION ON UPDATE NO ACTION;
