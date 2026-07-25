import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Il superadmin (unico abilitato ad approvare/rimuovere le registrazioni).
// Configurabile via env, default all'account di Giovanni.
export const SUPERADMIN_EMAIL = (process.env.SUPERADMIN_EMAIL ?? "gmwebdesigner1@gmail.com").toLowerCase();

export async function requireAdmin() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "admin") redirect("/dashboard");
  return session;
}

export async function isCurrentUserAdmin(): Promise<boolean> {
  const session = await auth();
  return session?.user?.role === "admin";
}

// Verifica autorevole (dal DB, non dal token) che l'utente loggato sia il superadmin.
export async function isCurrentUserSuperadmin(): Promise<boolean> {
  const session = await auth();
  if (!session?.user?.id) return false;
  const u = await prisma.user.findUnique({ where: { id: session.user.id }, select: { email: true } });
  return (u?.email ?? "").toLowerCase() === SUPERADMIN_EMAIL;
}
