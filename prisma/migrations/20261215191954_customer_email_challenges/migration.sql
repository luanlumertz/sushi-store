-- CreateEnum
CREATE TYPE "EmailChallengePurpose" AS ENUM ('CUSTOMER_REGISTRATION', 'ADMIN_REGISTRATION', 'EMAIL_VERIFICATION', 'PASSWORD_RESET');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "credentialsVersion" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "emailVerifiedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "EmailChallenge" (
    "id" TEXT NOT NULL,
    "contextId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "purpose" "EmailChallengePurpose" NOT NULL,
    "userId" TEXT,
    "codeNonce" TEXT NOT NULL,
    "codeExpiresAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "lastSentAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "sendCount" INTEGER NOT NULL DEFAULT 1,
    "verifiedAt" TIMESTAMP(3),

    CONSTRAINT "EmailChallenge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PendingRegistration" (
    "challengeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,

    CONSTRAINT "PendingRegistration_pkey" PRIMARY KEY ("challengeId")
);

-- CreateIndex
CREATE INDEX "EmailChallenge_expiresAt_idx" ON "EmailChallenge"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "EmailChallenge_contextId_email_purpose_key" ON "EmailChallenge"("contextId", "email", "purpose");

-- AddForeignKey
ALTER TABLE "EmailChallenge" ADD CONSTRAINT "EmailChallenge_contextId_fkey" FOREIGN KEY ("contextId") REFERENCES "DataContext"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmailChallenge" ADD CONSTRAINT "EmailChallenge_userId_contextId_fkey" FOREIGN KEY ("userId", "contextId") REFERENCES "User"("id", "contextId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PendingRegistration" ADD CONSTRAINT "PendingRegistration_challengeId_fkey" FOREIGN KEY ("challengeId") REFERENCES "EmailChallenge"("id") ON DELETE CASCADE ON UPDATE CASCADE;
