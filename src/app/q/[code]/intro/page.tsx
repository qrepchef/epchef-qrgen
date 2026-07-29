import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "Apertura QR…",
  robots: { index: false, follow: false },
};

const AUTO_REDIRECT_MS = 1500;

export default async function IntroPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const qr = await prisma.qrCode.findUnique({
    where: { shortCode: code },
    select: {
      name: true,
      logoDataUrl: true,
      fgColor: true,
      bgColor: true,
      isActive: true,
      useBrandedLanding: true,
      brandedLandingMessage: true,
      brandedLandingButton: true,
    },
  });
  if (!qr || !qr.isActive || !qr.useBrandedLanding) notFound();

  // L'edge route, raggiunta con ?go=1, salta la landing e fa il redirect vero
  const continueUrl = `/q/${code}?go=1`;

  // Testi col colore dei moduli del QR: leggibili sul bgColor per costruzione
  const accent = /^#[0-9a-fA-F]{6}$/.test(qr.fgColor ?? "") ? qr.fgColor : "#122A24";

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="card p-10 w-full max-w-md text-center" style={{ background: qr.bgColor }}>
        {qr.logoDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr.logoDataUrl} alt="" className="w-24 h-24 mx-auto mb-4 object-contain" />
        ) : (
          <div className="w-24 h-24 mx-auto mb-4 rounded-2xl bg-accent/10 flex items-center justify-center text-3xl">
            ✨
          </div>
        )}
        <h1 className="text-xl font-bold" style={{ color: accent }}>
          {qr.name}
        </h1>
        {qr.brandedLandingMessage && (
          <p className="text-sm mt-2" style={{ color: `${accent}CC` }}>
            {qr.brandedLandingMessage}
          </p>
        )}
        <a
          href={continueUrl}
          className="btn btn-primary mt-6 w-full"
          rel="noopener"
        >
          {qr.brandedLandingButton || "Continua"} →
        </a>
        <p className="text-xs mt-3" style={{ color: `${accent}99` }}>
          Reindirizzamento automatico…
        </p>
      </div>
      <meta httpEquiv="refresh" content={`${AUTO_REDIRECT_MS / 1000};url=${continueUrl}`} />
    </div>
  );
}
