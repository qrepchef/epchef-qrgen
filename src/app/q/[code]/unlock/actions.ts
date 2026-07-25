"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export async function unlockAndRedirectAction(
  code: string,
  password: string
): Promise<{ ok: boolean; error?: string; target?: string }> {
  const qr = await prisma.qrCode.findUnique({
    where: { shortCode: code },
    select: { passwordHash: true, isActive: true, targetUrl: true, expiresAt: true, scanLimit: true, _count: { select: { scans: true } } },
  });
  if (!qr || !qr.passwordHash) return { ok: false, error: "QR non trovato" };
  if (!qr.isActive) return { ok: false, error: "QR disattivato" };
  if (qr.expiresAt && qr.expiresAt < new Date()) return { ok: false, error: "QR scaduto" };
  if (qr.scanLimit && qr._count.scans >= qr.scanLimit) return { ok: false, error: "Limite scansioni raggiunto" };

  const valid = await bcrypt.compare(password, qr.passwordHash);
  if (!valid) return { ok: false, error: "Password errata" };

  let target = qr.targetUrl.trim();
  if (!/^https?:\/\//i.test(target) && !target.startsWith("mailto:") && !target.startsWith("tel:") && !target.startsWith("sms:")) {
    target = `https://${target}`;
  }
  return { ok: true, target };
}

export async function unlockServerAction(formData: FormData) {
  const code = String(formData.get("code") ?? "");
  const password = String(formData.get("password") ?? "");
  const res = await unlockAndRedirectAction(code, password);
  if (!res.ok || !res.target) {
    throw new Error(res.error ?? "Sblocco fallito");
  }
  redirect(res.target);
}
