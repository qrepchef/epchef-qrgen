// Client/server safe encoding helpers (no sharp/QRCode deps).

function escapeWifi(s: string): string {
  return s.replace(/([\\;,:"])/g, "\\$1");
}

function escapeVCard(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/([;,])/g, "\\$1").replace(/\r?\n/g, "\\n");
}

export type ContentType =
  | "url"
  | "text"
  | "wifi"
  | "email"
  | "phone"
  | "sms"
  | "whatsapp"
  | "vcard"
  | "feedback";

export function buildEncodedContent(input: {
  contentType: ContentType | string;
  payload: Record<string, string | undefined>;
}): string {
  const { contentType, payload } = input;
  switch (contentType) {
    case "url":
      return payload.url ?? "";
    case "text":
      return payload.text ?? "";
    case "email": {
      const to = payload.email ?? "";
      const subject = payload.subject ? `?subject=${encodeURIComponent(payload.subject)}` : "";
      return `mailto:${to}${subject}`;
    }
    case "phone":
      return `tel:${(payload.phone ?? "").replace(/\s/g, "")}`;
    case "sms":
      return `sms:${(payload.phone ?? "").replace(/\s/g, "")}${
        payload.message ? `?body=${encodeURIComponent(payload.message)}` : ""
      }`;
    case "whatsapp": {
      const phone = (payload.phone ?? "").replace(/\D/g, "");
      const msg = payload.message ? `?text=${encodeURIComponent(payload.message)}` : "";
      return `https://wa.me/${phone}${msg}`;
    }
    case "wifi": {
      const ssid = escapeWifi(payload.ssid ?? "");
      const pass = escapeWifi(payload.password ?? "");
      const enc = payload.encryption ?? "WPA";
      const hidden = payload.hidden === "true" ? "true" : "false";
      const passSegment = enc === "nopass" ? "" : `P:${pass};`;
      return `WIFI:T:${enc};S:${ssid};${passSegment}H:${hidden};;`;
    }
    case "vcard": {
      const parts = [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `FN:${escapeVCard(payload.fullName ?? "")}`,
        payload.organization ? `ORG:${escapeVCard(payload.organization)}` : "",
        payload.title ? `TITLE:${escapeVCard(payload.title)}` : "",
        payload.phone ? `TEL;TYPE=CELL:${payload.phone}` : "",
        payload.email ? `EMAIL:${payload.email}` : "",
        payload.url ? `URL:${payload.url}` : "",
        "END:VCARD",
      ].filter(Boolean);
      return parts.join("\r\n");
    }
    case "feedback":
      // I QR feedback sono sempre dinamici: il QR codifica lo short URL, non questo valore.
      // targetUrl resta un placeholder non usato per il redirect.
      return "feedback";
    default:
      return payload.url ?? payload.text ?? "";
  }
}
