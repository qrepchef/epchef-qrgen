import { headers } from "next/headers";

const PRODUCTION_HOST = "qr.chefemanuelepittalis.com";

export async function DevBanner() {
  const h = await headers();
  const host = h.get("host") ?? "";
  const isProd = host === PRODUCTION_HOST;
  const usesLocalRedirectBase = !!process.env.QR_REDIRECT_URL_BASE;

  if (isProd && !usesLocalRedirectBase) return null;

  const reasons: string[] = [];
  if (!isProd) reasons.push(`stai sul host "${host}"`);
  if (usesLocalRedirectBase) reasons.push(`è attiva QR_REDIRECT_URL_BASE=${process.env.QR_REDIRECT_URL_BASE}`);

  return (
    <div className="bg-red-500/10 border-b border-red-500/30 text-red-700 dark:text-red-400">
      <div className="mx-auto max-w-7xl px-6 py-2.5 flex items-center gap-3 text-sm">
        <span className="font-semibold">⚠️ Ambiente di sviluppo:</span>
        <span>
          {reasons.join(" + ")}. I QR generati qui <strong>non</strong> sono validi per la stampa.{" "}
          <a href={`https://${PRODUCTION_HOST}/dashboard`} className="underline font-medium">
            Apri il pannello di produzione →
          </a>
        </span>
      </div>
    </div>
  );
}
