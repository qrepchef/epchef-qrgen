"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { reviewNotificationEmail, sendEmail } from "@/lib/email";
import { extractClientIp, hashIp } from "@/lib/scan-tracking";

const schema = z.object({
  code: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().max(2000).optional().nullable(),
  name: z.string().max(120).optional().nullable(),
  email: z.union([z.string().email(), z.literal("")]).optional().nullable(),
});

export type SubmitReviewResult = {
  ok: boolean;
  error?: string;
  publicUrl?: string | null;
  ctaLabel?: string | null;
  thankYou?: string | null;
};

const DEFAULT_THANK_YOU = "Grazie per il tuo feedback!";

export async function submitReviewAction(input: z.infer<typeof schema>): Promise<SubmitReviewResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Dati non validi. Seleziona da 1 a 5 stelle." };
  }
  const { code, rating, comment, name, email } = parsed.data;

  const qr = await prisma.qrCode.findUnique({
    where: { shortCode: code },
    select: {
      id: true,
      name: true,
      contentType: true,
      isActive: true,
      expiresAt: true,
      scanLimit: true,
      feedbackPublicUrl: true,
      feedbackCtaLabel: true,
      feedbackThankYou: true,
      user: { select: { email: true } },
      _count: { select: { scans: true } },
    },
  });

  if (!qr || qr.contentType !== "feedback") return { ok: false, error: "Pagina non trovata." };
  if (!qr.isActive) return { ok: false, error: "Questo modulo non è più attivo." };
  if (qr.expiresAt && qr.expiresAt < new Date()) return { ok: false, error: "Questo modulo è scaduto." };

  const h = await headers();
  const ip = extractClientIp(h);
  const ipHash = ip ? hashIp(ip) : null;

  // Anti-spam soft: blocca invii ripetuti dallo stesso IP sullo stesso QR entro 60s.
  if (ipHash) {
    const recent = await prisma.review.findFirst({
      where: { qrCodeId: qr.id, ipHash, createdAt: { gt: new Date(Date.now() - 60_000) } },
      select: { id: true },
    });
    if (recent) {
      return {
        ok: true,
        publicUrl: qr.feedbackPublicUrl ?? null,
        ctaLabel: qr.feedbackCtaLabel ?? null,
        thankYou: qr.feedbackThankYou ?? DEFAULT_THANK_YOU,
      };
    }
  }

  const country = h.get("x-vercel-ip-country");
  const cityRaw = h.get("x-vercel-ip-city");
  const city = cityRaw ? decodeURIComponent(cityRaw) : null;

  const cleanComment = comment?.trim() || null;
  const cleanName = name?.trim() || null;
  const cleanEmail = email?.trim() || null;

  await prisma.review.create({
    data: {
      qrCodeId: qr.id,
      rating,
      comment: cleanComment,
      name: cleanName,
      email: cleanEmail,
      ipHash,
      country: country ?? null,
      city,
    },
  });

  // Notifica al proprietario del QR — non blocchiamo l'utente se l'email fallisce.
  if (qr.user?.email) {
    const proto = h.get("x-forwarded-proto") ?? "https";
    const host = h.get("host");
    const origin = host ? `${proto}://${host}` : process.env.APP_URL ?? process.env.NEXTAUTH_URL ?? "";
    try {
      await sendEmail(
        reviewNotificationEmail({
          toEmail: qr.user.email,
          qrName: qr.name,
          rating,
          comment: cleanComment,
          reviewerName: cleanName,
          reviewerEmail: cleanEmail,
          detailUrl: `${origin}/dashboard/${qr.id}`,
        })
      );
    } catch {
      // silenzioso: la recensione è salvata comunque
    }
  }

  return {
    ok: true,
    publicUrl: qr.feedbackPublicUrl ?? null,
    ctaLabel: qr.feedbackCtaLabel ?? null,
    thankYou: qr.feedbackThankYou ?? DEFAULT_THANK_YOU,
  };
}
