"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SUPERADMIN_EMAIL } from "@/lib/admin";
import { sendEmail, accountApprovedEmail } from "@/lib/email";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function requireAdminOrThrow() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  if (session.user.role !== "admin") throw new Error("Forbidden");
  return session;
}

// Verifica autorevole (dal DB) che chi agisce sia il superadmin.
async function requireSuperadminOrThrow() {
  const session = await requireAdminOrThrow();
  const u = await prisma.user.findUnique({ where: { id: session.user.id }, select: { email: true } });
  if ((u?.email ?? "").toLowerCase() !== SUPERADMIN_EMAIL) {
    throw new Error("Solo il superadmin può approvare o rimuovere le registrazioni.");
  }
  return session;
}

export async function approveUserAction(userId: string) {
  await requireSuperadminOrThrow();
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error("Utente non trovato.");
  if (user.status === "approved") return; // idempotente

  await prisma.user.update({ where: { id: userId }, data: { status: "approved" } });

  // Avvisa l'utente che ora può accedere (non blocca se l'email fallisce)
  sendEmail(accountApprovedEmail(user.email, user.name)).catch((e) =>
    console.error("account-approved email failed:", e)
  );

  revalidatePath("/admin/users");
  revalidatePath("/admin");
}

export async function rejectUserAction(userId: string) {
  const session = await requireSuperadminOrThrow();
  if (userId === session.user.id) {
    throw new Error("Non puoi rimuovere il tuo stesso account.");
  }
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, status: true } });
  if (!user) throw new Error("Utente non trovato.");
  // Per sicurezza, da questa azione si rimuovono solo registrazioni ancora in attesa.
  if (user.status === "approved") {
    throw new Error("L'utente è già approvato: usa l'eliminazione dalla tabella utenti.");
  }
  await prisma.user.delete({ where: { id: userId } });
  revalidatePath("/admin/users");
  revalidatePath("/admin");
}

export async function deleteUserAction(userId: string) {
  const session = await requireAdminOrThrow();
  if (userId === session.user.id) {
    throw new Error("Non puoi eliminare il tuo stesso account dalla pagina admin.");
  }
  const exists = await prisma.user.findUnique({ where: { id: userId } });
  if (!exists) throw new Error("Utente non trovato.");

  await prisma.user.delete({ where: { id: userId } });
  revalidatePath("/admin/users");
  revalidatePath("/admin");
  revalidatePath("/admin/qrs");
}

export async function deleteUserAndRedirectAction(userId: string) {
  await deleteUserAction(userId);
  redirect("/admin/users");
}

export async function deleteQrAdminAction(qrId: string) {
  await requireAdminOrThrow();
  await prisma.qrCode.delete({ where: { id: qrId } });
  revalidatePath("/admin/qrs");
  revalidatePath("/admin");
}

export async function toggleUserRoleAction(userId: string) {
  const session = await requireAdminOrThrow();
  if (userId === session.user.id) {
    throw new Error("Non puoi cambiare il tuo stesso ruolo.");
  }
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error("Utente non trovato.");
  await prisma.user.update({
    where: { id: userId },
    data: { role: user.role === "admin" ? "user" : "admin" },
  });
  revalidatePath("/admin/users");
}
