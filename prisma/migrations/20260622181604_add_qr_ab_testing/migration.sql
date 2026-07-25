-- AlterTable
ALTER TABLE "QrCode" ADD COLUMN     "splitB" INTEGER,
ADD COLUMN     "targetUrlB" TEXT;

-- AlterTable
ALTER TABLE "Scan" ADD COLUMN     "variant" TEXT;
