-- AlterTable
ALTER TABLE "QrCode" ADD COLUMN "shareToken" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "QrCode_shareToken_key" ON "QrCode"("shareToken");
