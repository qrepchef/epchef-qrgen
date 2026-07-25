import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { UnlockForm } from "./unlock-form";

export const metadata = {
  title: "Sblocca QR",
  robots: { index: false, follow: false },
};

export default async function UnlockPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const qr = await prisma.qrCode.findUnique({
    where: { shortCode: code },
    select: { name: true, passwordHash: true, isActive: true },
  });
  if (!qr || !qr.passwordHash || !qr.isActive) notFound();

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="card p-8 w-full max-w-md text-center">
        <div className="text-3xl mb-3">🔒</div>
        <h1 className="text-2xl font-bold mb-1">QR protetto</h1>
        <p className="text-sm text-muted mb-6">
          &laquo;{qr.name}&raquo; richiede una password per essere aperto.
        </p>
        <UnlockForm code={code} />
      </div>
    </div>
  );
}
