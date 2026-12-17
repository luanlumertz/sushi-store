ALTER TYPE "EmailChallengePurpose" ADD VALUE 'LOGIN_VERIFICATION';

ALTER TABLE "User" ADD COLUMN "loginVerificationEnabled" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "EmailChallenge" ADD COLUMN "credentialsVersion" INTEGER;
