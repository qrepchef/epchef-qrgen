"use server";

import bcrypt from "bcryptjs";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SUPERADMIN_EMAIL } from "@/lib/admin";
import { generateUniqueShortCode } from "@/lib/short-code";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const MAX_LOGO_BYTES = 1_500_000; // ~1.5MB including base64 overhead

const shortCodeRegex = /^[a-zA-Z0-9_-]{4,30}$/;
const baseSchema = z.object({
  name: z.string().min(1).max(120),
  type: z.enum(["static", "dynamic"]),
  contentType: z.enum(["url", "text", "wifi", "email", "phone", "sms", "whatsapp", "vcard", "feedback"]),
  targetUrl: z.string().min(1).max(8000),
  payload: z.record(z.string(), z.string().optional()).optional().nullable(),
  customShortCode: z
    .string()
    .regex(shortCodeRegex, "Solo lettere/numeri/_/-, da 4 a 30 caratteri")
    .optional()
    .nullable(),
  fgColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  bgColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  dotStyle: z.enum(["square", "rounded", "dots"]),
  cornerStyle: z.enum(["square", "rounded", "extra-rounded"]),
  errorLevel: z.enum(["L", "M", "Q", "H"]),
  logoDataUrl: z
    .string()
    .max(MAX_LOGO_BYTES, "Logo troppo grande (max 1.5MB)")
    .optional()
    .nullable(),
  logoSize: z.coerce.number().min(5).max(40).default(20),
  logoPadding: z.coerce.number().min(0).max(30).default(12),
  logoRadius: z.coerce.number().min(0).max(50).default(20),
  logoBgColor: z.string().nullable().optional(),
  utmSource: z.string().max(80).optional().nullable(),
  utmMedium: z.string().max(80).optional().nullable(),
  utmCampaign: z.string().max(80).optional().nullable(),
  utmTerm: z.string().max(80).optional().nullable(),
  utmContent: z.string().max(80).optional().nullable(),
  expiresAt: z.union([z.string(), z.null()]).optional(), // ISO string yyyy-mm-dd or full datetime
  scanLimit: z.coerce.number().int().positive().nullable().optional(),
  // password === "" → rimuove la protezione; password === undefined → invariato in update
  password: z.union([z.string().min(4).max(128), z.literal("")]).optional().nullable(),
  useBrandedLanding: z.boolean().optional(),
  brandedLandingMessage: z.string().max(200).optional().nullable(),
  brandedLandingButton: z.string().max(40).optional().nullable(),
  targetUrlB: z.string().max(8000).nullable().optional(),
  splitB: z.coerce.number().int().min(1).max(99).nullable().optional(),
  // Feedback / Review QR
  feedbackPublicUrl: z.string().max(2000).optional().nullable(),
  feedbackHeading: z.string().max(120).optional().nullable(),
  feedbackThankYou: z.string().max(300).optional().nullable(),
  feedbackCtaLabel: z.string().max(60).optional().nullable(),
  feedbackCollectContact: z.boolean().optional(),
});

// Normalizza un URL inserito dall'utente: aggiunge https:// se manca lo schema.
function normalizeExternalUrl(value: string | null | undefined): string | null {
  const v = value?.trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v;
  return `https://${v}`;
}

export async function createQrAction(input: z.infer<typeof baseSchema>) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  const parsed = baseSchema.parse(input);

  if (parsed.type === "dynamic" && parsed.contentType !== "url" && parsed.contentType !== "feedback") {
    throw new Error("I QR dinamici supportano solo URL o Feedback.");
  }
  if (parsed.contentType === "feedback" && parsed.type !== "dynamic") {
    throw new Error("I QR feedback devono essere dinamici.");
  }

  let shortCode: string | null = null;
  if (parsed.type === "dynamic") {
    if (parsed.customShortCode) {
      const taken = await prisma.qrCode.findUnique({ where: { shortCode: parsed.customShortCode } });
      if (taken) throw new Error("Questo short code è già in uso. Scegline un altro.");
      shortCode = parsed.customShortCode;
    } else {
      shortCode = await generateUniqueShortCode();
    }
  }

  const qr = await prisma.qrCode.create({
    data: {
      userId: session.user.id,
      name: parsed.name,
      type: parsed.type,
      contentType: parsed.contentType,
      targetUrl: parsed.targetUrl,
      payloadJson: parsed.payload ? JSON.stringify(parsed.payload) : null,
      shortCode,
      fgColor: parsed.fgColor,
      bgColor: parsed.bgColor,
      dotStyle: parsed.dotStyle,
      cornerStyle: parsed.cornerStyle,
      errorLevel: parsed.errorLevel,
      logoDataUrl: parsed.logoDataUrl ?? null,
      logoSize: parsed.logoSize,
      logoPadding: parsed.logoPadding,
      logoRadius: parsed.logoRadius,
      logoBgColor: parsed.logoBgColor ?? null,
      utmSource: parsed.utmSource ?? null,
      utmMedium: parsed.utmMedium ?? null,
      utmCampaign: parsed.utmCampaign ?? null,
      utmTerm: parsed.utmTerm ?? null,
      utmContent: parsed.utmContent ?? null,
      expiresAt: parsed.expiresAt ? new Date(parsed.expiresAt) : null,
      scanLimit: parsed.scanLimit ?? null,
      passwordHash: parsed.password ? await bcrypt.hash(parsed.password, 10) : null,
      useBrandedLanding: parsed.useBrandedLanding ?? false,
      brandedLandingMessage: parsed.brandedLandingMessage ?? null,
      brandedLandingButton: parsed.brandedLandingButton ?? null,
      targetUrlB: parsed.targetUrlB || null,
      splitB: parsed.targetUrlB ? (parsed.splitB ?? 50) : null,
      feedbackPublicUrl: parsed.contentType === "feedback" ? normalizeExternalUrl(parsed.feedbackPublicUrl) : null,
      feedbackHeading: parsed.contentType === "feedback" ? parsed.feedbackHeading?.trim() || null : null,
      feedbackThankYou: parsed.contentType === "feedback" ? parsed.feedbackThankYou?.trim() || null : null,
      feedbackCtaLabel: parsed.contentType === "feedback" ? parsed.feedbackCtaLabel?.trim() || null : null,
      feedbackCollectContact: parsed.contentType === "feedback" ? (parsed.feedbackCollectContact ?? true) : true,
    },
  });

  revalidatePath("/dashboard");
  redirect(`/dashboard/${qr.id}`);
}

const updateSchema = baseSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export async function updateQrAction(id: string, input: z.infer<typeof updateSchema>) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  const qr = await prisma.qrCode.findFirst({ where: { id, userId: session.user.id } });
  if (!qr) throw new Error("Not found");
  if (qr.locked) {
    throw new Error("Questo QR è bloccato. Sbloccalo prima di modificarlo.");
  }

  const parsed = updateSchema.parse(input);

  // For dynamic QRs the contentType must remain URL or feedback
  const nextType = parsed.type ?? qr.type;
  const nextContentType = parsed.contentType ?? qr.contentType;
  if (nextType === "dynamic" && nextContentType !== "url" && nextContentType !== "feedback") {
    throw new Error("I QR dinamici supportano solo URL o Feedback.");
  }

  // Cambio short code (solo QR dinamici): cambia URL e disegno del QR.
  // Il builder manda customShortCode solo se diverso da quello attuale.
  let nextShortCode: string | undefined;
  if (parsed.customShortCode && parsed.customShortCode !== qr.shortCode) {
    if (nextType !== "dynamic") throw new Error("Lo short code esiste solo per i QR dinamici.");
    const taken = await prisma.qrCode.findUnique({ where: { shortCode: parsed.customShortCode } });
    if (taken) throw new Error("Questo short code è già in uso. Scegline un altro.");
    nextShortCode = parsed.customShortCode;
  }

  await prisma.qrCode.update({
    where: { id },
    data: {
      name: parsed.name,
      type: parsed.type,
      shortCode: nextShortCode,
      contentType: parsed.contentType,
      targetUrl: parsed.targetUrl,
      payloadJson:
        parsed.payload === undefined ? undefined : parsed.payload ? JSON.stringify(parsed.payload) : null,
      fgColor: parsed.fgColor,
      bgColor: parsed.bgColor,
      dotStyle: parsed.dotStyle,
      cornerStyle: parsed.cornerStyle,
      errorLevel: parsed.errorLevel,
      logoDataUrl: parsed.logoDataUrl === undefined ? undefined : parsed.logoDataUrl,
      logoSize: parsed.logoSize,
      logoPadding: parsed.logoPadding,
      logoRadius: parsed.logoRadius,
      logoBgColor: parsed.logoBgColor === undefined ? undefined : parsed.logoBgColor,
      isActive: parsed.isActive,
      utmSource: parsed.utmSource === undefined ? undefined : parsed.utmSource,
      utmMedium: parsed.utmMedium === undefined ? undefined : parsed.utmMedium,
      utmCampaign: parsed.utmCampaign === undefined ? undefined : parsed.utmCampaign,
      utmTerm: parsed.utmTerm === undefined ? undefined : parsed.utmTerm,
      utmContent: parsed.utmContent === undefined ? undefined : parsed.utmContent,
      expiresAt:
        parsed.expiresAt === undefined
          ? undefined
          : parsed.expiresAt
            ? new Date(parsed.expiresAt)
            : null,
      scanLimit: parsed.scanLimit === undefined ? undefined : parsed.scanLimit,
      passwordHash:
        parsed.password === undefined
          ? undefined
          : parsed.password === "" || parsed.password === null
            ? null
            : await bcrypt.hash(parsed.password, 10),
      useBrandedLanding: parsed.useBrandedLanding ?? undefined,
      brandedLandingMessage:
        parsed.brandedLandingMessage === undefined ? undefined : parsed.brandedLandingMessage,
      brandedLandingButton:
        parsed.brandedLandingButton === undefined ? undefined : parsed.brandedLandingButton,
      targetUrlB: parsed.targetUrlB === undefined ? undefined : parsed.targetUrlB || null,
      splitB:
        parsed.targetUrlB === undefined
          ? undefined
          : parsed.targetUrlB
            ? (parsed.splitB ?? 50)
            : null,
      feedbackPublicUrl:
        parsed.feedbackPublicUrl === undefined ? undefined : normalizeExternalUrl(parsed.feedbackPublicUrl),
      feedbackHeading:
        parsed.feedbackHeading === undefined ? undefined : parsed.feedbackHeading?.trim() || null,
      feedbackThankYou:
        parsed.feedbackThankYou === undefined ? undefined : parsed.feedbackThankYou?.trim() || null,
      feedbackCtaLabel:
        parsed.feedbackCtaLabel === undefined ? undefined : parsed.feedbackCtaLabel?.trim() || null,
      feedbackCollectContact:
        parsed.feedbackCollectContact === undefined ? undefined : parsed.feedbackCollectContact,
    },
  });
  revalidatePath(`/dashboard/${id}`);
  revalidatePath("/dashboard");
}

export async function deleteQrAction(id: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  const qr = await prisma.qrCode.findFirst({ where: { id, userId: session.user.id } });
  if (!qr) throw new Error("Not found");
  if (qr.locked) throw new Error("Questo QR è bloccato. Sbloccalo prima di eliminarlo.");
  await prisma.qrCode.delete({ where: { id } });
  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function duplicateQrAction(id: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  const qr = await prisma.qrCode.findFirst({ where: { id, userId: session.user.id } });
  if (!qr) throw new Error("Not found");

  // Copia design e contenuti; MAI lo shortCode: il duplicato è un QR nuovo,
  // con un codice (e quindi un QR grafico) diverso dall'originale.
  const copy = await prisma.qrCode.create({
    data: {
      userId: session.user.id,
      name: `${qr.name} (copia)`.slice(0, 120),
      type: qr.type,
      contentType: qr.contentType,
      targetUrl: qr.targetUrl,
      payloadJson: qr.payloadJson,
      shortCode: qr.type === "dynamic" ? await generateUniqueShortCode() : null,
      isActive: true,
      passwordHash: qr.passwordHash,
      expiresAt: qr.expiresAt,
      scanLimit: qr.scanLimit,
      utmSource: qr.utmSource,
      utmMedium: qr.utmMedium,
      utmCampaign: qr.utmCampaign,
      utmTerm: qr.utmTerm,
      utmContent: qr.utmContent,
      useBrandedLanding: qr.useBrandedLanding,
      brandedLandingMessage: qr.brandedLandingMessage,
      brandedLandingButton: qr.brandedLandingButton,
      targetUrlB: qr.targetUrlB,
      splitB: qr.splitB,
      feedbackPublicUrl: qr.feedbackPublicUrl,
      feedbackHeading: qr.feedbackHeading,
      feedbackThankYou: qr.feedbackThankYou,
      feedbackCtaLabel: qr.feedbackCtaLabel,
      feedbackCollectContact: qr.feedbackCollectContact,
      fgColor: qr.fgColor,
      bgColor: qr.bgColor,
      gradient: qr.gradient,
      dotStyle: qr.dotStyle,
      cornerStyle: qr.cornerStyle,
      logoDataUrl: qr.logoDataUrl,
      logoSize: qr.logoSize,
      logoPadding: qr.logoPadding,
      logoRadius: qr.logoRadius,
      logoBgColor: qr.logoBgColor,
      errorLevel: qr.errorLevel,
      // esclusi di proposito: shareToken (va rigenerato), locked/lockedAt (il duplicato nasce libero)
    },
  });

  revalidatePath("/dashboard");
  redirect(`/dashboard/${copy.id}`);
}

export async function generateShareTokenAction(id: string): Promise<{ token: string }> {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  const qr = await prisma.qrCode.findFirst({ where: { id, userId: session.user.id } });
  if (!qr) throw new Error("Not found");

  // 24 bytes base64url = ~32 chars, ricorda: non confondere con shortCode
  const token = generateTokenUrlSafe(24);
  await prisma.qrCode.update({ where: { id }, data: { shareToken: token } });
  revalidatePath(`/dashboard/${id}`);
  return { token };
}

export async function revokeShareTokenAction(id: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  const qr = await prisma.qrCode.findFirst({ where: { id, userId: session.user.id } });
  if (!qr) throw new Error("Not found");
  await prisma.qrCode.update({ where: { id }, data: { shareToken: null } });
  revalidatePath(`/dashboard/${id}`);
}

function generateTokenUrlSafe(byteLength: number): string {
  // Web-crypto disponibile in Node 18+
  const buf = new Uint8Array(byteLength);
  crypto.getRandomValues(buf);
  return Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function toggleQrActiveAction(id: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  const qr = await prisma.qrCode.findFirst({ where: { id, userId: session.user.id } });
  if (!qr) throw new Error("Not found");
  if (qr.locked) throw new Error("Questo QR è bloccato. Sbloccalo prima di metterlo in pausa o riattivarlo.");
  await prisma.qrCode.update({ where: { id }, data: { isActive: !qr.isActive } });
  revalidatePath(`/dashboard/${id}`);
  revalidatePath("/dashboard");
}

export async function lockQrAction(id: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  const qr = await prisma.qrCode.findFirst({ where: { id, userId: session.user.id } });
  if (!qr) throw new Error("Not found");
  if (qr.locked) return; // idempotente

  await prisma.qrCode.update({
    where: { id },
    data: { locked: true, lockedAt: new Date() },
  });
  revalidatePath(`/dashboard/${id}`);
  revalidatePath("/dashboard");
}

export async function unlockQrAction(id: string, password: string): Promise<{ ok: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user) return { ok: false, error: "Non autenticato" };
  const qr = await prisma.qrCode.findFirst({ where: { id, userId: session.user.id } });
  if (!qr) return { ok: false, error: "QR non trovato" };
  if (!qr.locked) return { ok: true }; // già sbloccato

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user?.passwordHash) return { ok: false, error: "Account senza password (login social non supportato per lo sblocco)" };

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return { ok: false, error: "Password errata" };

  await prisma.qrCode.update({
    where: { id },
    data: { locked: false, lockedAt: null },
  });
  revalidatePath(`/dashboard/${id}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

// ---- Cancellazione scansioni (richiede riconferma password account) ----

// Verifica che chi agisce sia il proprietario del QR (o il superadmin) e abbia
// reinserito correttamente la password del proprio account.
async function verifyOwnerOrSuperadminWithPassword(
  qrUserId: string,
  password: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await auth();
  if (!session?.user) return { ok: false, error: "Non autenticato" };
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { passwordHash: true, email: true },
  });
  if (!user?.passwordHash) return { ok: false, error: "Account senza password" };
  const isOwner = qrUserId === session.user.id;
  const isSuper = (user.email ?? "").toLowerCase() === SUPERADMIN_EMAIL;
  if (!isOwner && !isSuper) return { ok: false, error: "Non autorizzato" };
  if (!password) return { ok: false, error: "Password obbligatoria" };
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return { ok: false, error: "Password errata" };
  return { ok: true };
}

export async function deleteScanAction(
  scanId: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  const scan = await prisma.scan.findUnique({
    where: { id: scanId },
    select: { id: true, qrCode: { select: { id: true, userId: true } } },
  });
  if (!scan) return { ok: false, error: "Scansione non trovata" };
  const check = await verifyOwnerOrSuperadminWithPassword(scan.qrCode.userId, password);
  if (!check.ok) return check;

  await prisma.scan.delete({ where: { id: scanId } });
  revalidatePath(`/dashboard/${scan.qrCode.id}`);
  return { ok: true };
}

export async function deleteAllScansAction(
  qrId: string,
  password: string
): Promise<{ ok: boolean; error?: string; count?: number }> {
  const qr = await prisma.qrCode.findUnique({ where: { id: qrId }, select: { id: true, userId: true } });
  if (!qr) return { ok: false, error: "QR non trovato" };
  const check = await verifyOwnerOrSuperadminWithPassword(qr.userId, password);
  if (!check.ok) return check;

  const res = await prisma.scan.deleteMany({ where: { qrCodeId: qrId } });
  revalidatePath(`/dashboard/${qrId}`);
  return { ok: true, count: res.count };
}
