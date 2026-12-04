-- CreateEnum
CREATE TYPE "DemoSimulationMode" AS ENUM ('AUTOMATIC', 'MANUAL');

-- AlterTable
ALTER TABLE "DemoSession" ADD COLUMN     "simulationMode" "DemoSimulationMode" NOT NULL DEFAULT 'MANUAL';

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "nextSimulationAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Order_contextId_nextSimulationAt_id_idx" ON "Order"("contextId", "nextSimulationAt", "id");
