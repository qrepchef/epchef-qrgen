/**
 * Costruisce l'URL pubblico che il QR dinamico deve contenere.
 * - In produzione: prefisso `https://` + SHORT_DOMAIN
 * - In sviluppo: QR_REDIRECT_URL_BASE può sovrascrivere (es. http://192.168.1.51:3000)
 *   per consentire la scansione dal cellulare sulla stessa rete.
 */
export function buildShortUrl(shortCode: string): string {
  const base = process.env.QR_REDIRECT_URL_BASE;
  if (base) return `${base.replace(/\/+$/, "")}/q/${shortCode}`;
  const domain = process.env.SHORT_DOMAIN ?? "gmw.qr";
  return `https://${domain}/q/${shortCode}`;
}
