import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ResetPasswordForm } from "./reset-form";

export default async function ResetPasswordPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  const record = await prisma.passwordResetToken.findUnique({
    where: { token },
    select: { id: true, expiresAt: true, usedAt: true },
  });

  const invalid = !record || record.usedAt !== null || record.expiresAt < new Date();

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="card p-8 w-full max-w-md">
        <h1 className="text-2xl font-bold mb-1">Nuova password</h1>
        <p className="text-sm text-muted mb-6">Imposta una password nuova per il tuo account.</p>

        {invalid ? (
          <div className="space-y-4">
            <div className="text-sm p-4 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400">
              Il link non è valido o è scaduto. I link di reset durano 1 ora e possono essere usati una sola volta.
            </div>
            <Link href="/forgot-password" className="btn btn-primary w-full">
              Richiedi un nuovo link
            </Link>
          </div>
        ) : (
          <ResetPasswordForm token={token} />
        )}

        <p className="text-sm text-muted mt-6 text-center">
          <Link href="/login" className="hover:text-fg hover:underline">
            ← Torna al login
          </Link>
        </p>
      </div>
    </div>
  );
}
