-- Feedback / Review QR: nuove colonne di configurazione su QrCode
ALTER TABLE "QrCode" ADD COLUMN "feedbackPublicUrl" TEXT;
ALTER TABLE "QrCode" ADD COLUMN "feedbackHeading" TEXT;
ALTER TABLE "QrCode" ADD COLUMN "feedbackThankYou" TEXT;
ALTER TABLE "QrCode" ADD COLUMN "feedbackCtaLabel" TEXT;
ALTER TABLE "QrCode" ADD COLUMN "feedbackCollectContact" BOOLEAN NOT NULL DEFAULT true;

-- Recensioni lasciate dai clienti che scansionano un QR di tipo feedback
CREATE TABLE "Review" (
    "id" TEXT NOT NULL,
    "qrCodeId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "name" TEXT,
    "email" TEXT,
    "ipHash" TEXT,
    "country" TEXT,
    "city" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Review_qrCodeId_idx" ON "Review"("qrCodeId");
CREATE INDEX "Review_createdAt_idx" ON "Review"("createdAt");

ALTER TABLE "Review" ADD CONSTRAINT "Review_qrCodeId_fkey"
    FOREIGN KEY ("qrCodeId") REFERENCES "QrCode"("id") ON DELETE CASCADE ON UPDATE CASCADE;
