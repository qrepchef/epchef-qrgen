import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { FeedbackForm } from "./feedback-form";

export const metadata = {
  title: "Lascia una valutazione",
  robots: { index: false, follow: false },
};

const DEFAULT_HEADING = "Com'è andata?";
const DEFAULT_THANK_YOU = "Grazie per il tuo feedback!";

export default async function FeedbackPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const qr = await prisma.qrCode.findUnique({
    where: { shortCode: code },
    select: {
      name: true,
      contentType: true,
      isActive: true,
      expiresAt: true,
      scanLimit: true,
      logoDataUrl: true,
      bgColor: true,
      fgColor: true,
      feedbackHeading: true,
      feedbackThankYou: true,
      feedbackCollectContact: true,
      _count: { select: { scans: true } },
    },
  });

  if (!qr || qr.contentType !== "feedback") notFound();

  const expired = qr.expiresAt ? qr.expiresAt < new Date() : false;
  const limitReached = qr.scanLimit ? qr._count.scans >= qr.scanLimit : false;
  const closed = !qr.isActive || expired || limitReached;

  const accent = qr.fgColor && /^#[0-9a-fA-F]{6}$/.test(qr.fgColor) ? qr.fgColor : "#002252";

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-12">
      <div className="card p-8 w-full max-w-md" style={{ background: qr.bgColor || "#ffffff" }}>
        <div className="text-center mb-6">
          {qr.logoDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr.logoDataUrl} alt="" className="w-20 h-20 mx-auto mb-4 object-contain" />
          ) : (
            <div
              className="w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center text-2xl"
              style={{ background: `${accent}1a`, color: accent }}
            >
              ★
            </div>
          )}
          <p className="text-sm font-semibold" style={{ color: "#71727b" }}>
            {qr.name}
          </p>
          <h1 className="text-2xl font-bold mt-1" style={{ color: "#04081a" }}>
            {qr.feedbackHeading || DEFAULT_HEADING}
          </h1>
        </div>

        {closed ? (
          <p className="text-center text-sm" style={{ color: "#555" }}>
            Questo modulo di valutazione non è al momento disponibile.
          </p>
        ) : (
          <FeedbackForm
            code={code}
            collectContact={qr.feedbackCollectContact}
            accentColor={accent}
            defaultThankYou={qr.feedbackThankYou || DEFAULT_THANK_YOU}
          />
        )}
      </div>
    </div>
  );
}
