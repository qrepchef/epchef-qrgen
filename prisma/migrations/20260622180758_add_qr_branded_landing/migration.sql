-- AlterTable
ALTER TABLE "QrCode" ADD COLUMN     "brandedLandingButton" TEXT,
ADD COLUMN     "brandedLandingMessage" TEXT,
ADD COLUMN     "useBrandedLanding" BOOLEAN NOT NULL DEFAULT false;
