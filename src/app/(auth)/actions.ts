"use server";

import bcrypt from "bcryptjs";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { signIn } from "@/lib/auth";
import { AuthError } from "next-auth";
import { sendEmail, registrationReceivedEmail, newRegistrationAdminEmail, passwordResetEmail } from "@/lib/email";
import { SUPERADMIN_EMAIL } from "@/lib/admin";

const appUrl = process.env.APP_URL ?? process.env.NEXTAUTH_URL ?? "http://localhost:3000";
const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000; // 1h

const registerSchema = z.object({
  email: z.string().email("Email non valida"),
  password: z.string().min(8, "Almeno 8 caratteri"),
  name: z.string().min(1, "Obbligatorio").max(64).optional(),
});

export async function registerAction(formData: FormData): Promise<{ error?: string; ok?: boolean }> {
  const consent = formData.get("consent");
  if (consent !== "on" && consent !== "true") {
    return { error: "Devi accettare Privacy Policy e Termini di Servizio per registrarti." };
  }

  const parsed = registerSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    name: formData.get("name") ?? undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dati non validi" };
  }

  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) return { error: "Email già registrata" };

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);

  // L'utente viene creato in stato "pending" (default schema): NON può ancora accedere
  // finché il superadmin non lo approva. Niente auto-login qui.
  const created = await prisma.user.create({
    data: {
      email: parsed.data.email,
      name: parsed.data.name,
      passwordHash,
    },
  });

  // Conferma all'utente + notifica al superadmin (non bloccano la registrazione se falliscono)
  sendEmail(registrationReceivedEmail(created.email, created.name)).catch((e) => {
    console.error("registration-received email failed:", e);
  });
  sendEmail(newRegistrationAdminEmail(SUPERADMIN_EMAIL, created.email, created.name)).catch((e) => {
    console.error("new-registration admin email failed:", e);
  });

  return { ok: true };
}

export async function loginAction(formData: FormData): Promise<{ error?: string }> {
  const email = formData.get("email");
  const password = formData.get("password");
  if (typeof email !== "string" || typeof password !== "string") {
    return { error: "Dati non validi" };
  }

  // Messaggio chiaro se l'account esiste ma è ancora in attesa di approvazione
  const pendingUser = await prisma.user.findUnique({ where: { email }, select: { status: true } });
  if (pendingUser && pendingUser.status !== "approved") {
    return {
      error: "Il tuo account è in attesa di approvazione dall'amministratore. Ti avviseremo via email appena sarà attivo.",
    };
  }

  try {
    await signIn("credentials", { email, password, redirectTo: "/dashboard" });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Email o password non corretti" };
    }
    throw error;
  }
  return {};
}

const forgotSchema = z.object({ email: z.string().email() });

export async function requestPasswordResetAction(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const parsed = forgotSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return { ok: false, error: "Email non valida" };

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });

  // Rispondiamo SEMPRE ok per non rivelare se l'email è registrata o no.
  if (user) {
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MS);

    // Invalida eventuali token precedenti dello stesso utente non ancora usati
    await prisma.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    });

    await prisma.passwordResetToken.create({
      data: { userId: user.id, token, expiresAt },
    });

    const resetUrl = `${appUrl}/reset-password/${token}`;
    await sendEmail(passwordResetEmail(user.email, resetUrl, user.name)).catch((e) =>
      console.error("password reset email failed:", e)
    );
  }

  return { ok: true };
}

const resetSchema = z
  .object({
    token: z.string().min(20),
    password: z.string().min(8, "Almeno 8 caratteri"),
    confirm: z.string().min(8),
  })
  .refine((d) => d.password === d.confirm, { message: "Le password non coincidono", path: ["confirm"] });

export async function resetPasswordAction(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const parsed = resetSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dati non validi" };

  const record = await prisma.passwordResetToken.findUnique({
    where: { token: parsed.data.token },
    include: { user: true },
  });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return { ok: false, error: "Link non valido o scaduto. Richiedine uno nuovo." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ]);

  return { ok: true };
}
