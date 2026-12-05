-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('CUSTOMER', 'ADMIN');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "contextId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'CUSTOMER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_contextId_email_key" ON "User"("contextId", "email");

-- CreateIndex
CREATE UNIQUE INDEX "User_id_contextId_key" ON "User"("id", "contextId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_contextId_fkey" FOREIGN KEY ("contextId") REFERENCES "DataContext"("id") ON DELETE CASCADE ON UPDATE CASCADE;
