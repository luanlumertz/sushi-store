CREATE TABLE "CustomerAddress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "contextId" TEXT NOT NULL,
    "label" TEXT,
    "street" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "complement" TEXT,
    "district" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "postalCode" TEXT,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CustomerAddress_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CustomerAddress_userId_contextId_createdAt_idx" ON "CustomerAddress"("userId", "contextId", "createdAt");

ALTER TABLE "CustomerAddress" ADD CONSTRAINT "CustomerAddress_userId_contextId_fkey" FOREIGN KEY ("userId", "contextId") REFERENCES "User"("id", "contextId") ON DELETE CASCADE ON UPDATE CASCADE;
