-- Stato di approvazione registrazione. I nuovi iscritti partono "pending".
ALTER TABLE "User" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'pending';

-- CRITICO: tutti gli utenti GIÀ esistenti vengono promossi a "approved",
-- così nessuno (incluso il superadmin) resta bloccato fuori dopo il deploy.
UPDATE "User" SET "status" = 'approved';
