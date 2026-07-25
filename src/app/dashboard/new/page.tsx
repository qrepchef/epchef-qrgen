import { QrBuilder } from "@/components/qr-builder";
import { buildShortUrl } from "@/lib/short-url";

export default function NewQrPage() {
  // Calcola l'URL base che apparirà nel QR (es. http://192.168.1.51:3000 in dev, https://gmw.qr in prod)
  const shortUrlBase = buildShortUrl("").replace(/\/q\/$/, "");
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Crea QR code</h1>
        <p className="text-sm text-muted mt-1">Scegli il tipo, inserisci il contenuto e personalizza. L&apos;anteprima si aggiorna in tempo reale.</p>
      </div>
      <QrBuilder
        shortDomain={process.env.SHORT_DOMAIN ?? "gmw.qr"}
        shortUrlBase={shortUrlBase}
      />
    </div>
  );
}
