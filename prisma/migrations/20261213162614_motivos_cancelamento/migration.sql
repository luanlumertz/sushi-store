CREATE TYPE "CancellationReason" AS ENUM ('ORDERED_BY_MISTAKE', 'INCORRECT_ADDRESS', 'CHANGED_MIND', 'OTHER');

ALTER TABLE "OrderCancellationRequest"
ADD COLUMN "reason" "CancellationReason",
ADD COLUMN "customerComment" TEXT,
ADD COLUMN "decisionComment" TEXT;
