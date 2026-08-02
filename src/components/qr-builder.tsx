"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { createQrAction, updateQrAction } from "@/app/dashboard/actions";
import { buildEncodedContent, type ContentType } from "@/lib/qr-encode";

type QrType = "static" | "dynamic";
type DotStyle = "square" | "rounded" | "dots";
type CornerStyle = "square" | "rounded" | "extra-rounded";

type Initial = {
  id?: string;
  name?: string;
  type?: QrType;
  contentType?: ContentType;
  targetUrl?: string;
  payloadJson?: string | null;
  fgColor?: string;
  bgColor?: string;
  dotStyle?: DotStyle;
  cornerStyle?: CornerStyle;
  errorLevel?: "L" | "M" | "Q" | "H";
  logoDataUrl?: string | null;
  logoSize?: number;
  logoPadding?: number;
  logoRadius?: number;
  logoBgColor?: string | null;
  shortCode?: string | null;
  locked?: boolean;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  utmTerm?: string | null;
  utmContent?: string | null;
  expiresAt?: string | Date | null;
  scanLimit?: number | null;
  hasPassword?: boolean;
  useBrandedLanding?: boolean;
  brandedLandingMessage?: string | null;
  brandedLandingButton?: string | null;
  targetUrlB?: string | null;
  splitB?: number | null;
  feedbackPublicUrl?: string | null;
  feedbackHeading?: string | null;
  feedbackThankYou?: string | null;
  feedbackCtaLabel?: string | null;
  feedbackCollectContact?: boolean;
};

const PRESET_COLORS = [
  "#000000",
  "#122A24",
  "#0EA5E9",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#EC4899",
  "#8B5CF6",
];

type LogoBgMode = "match" | "white" | "transparent" | "custom";

function resolveBgMode(value: string | null | undefined): LogoBgMode {
  if (value === undefined || value === null) return "match";
  if (value === "transparent") return "transparent";
  if (value.toLowerCase() === "#ffffff") return "white";
  return "custom";
}

function parsePayload(json: string | null | undefined): Record<string, string> {
  if (!json) return {};
  try {
    const parsed = JSON.parse(json);
    if (parsed && typeof parsed === "object") {
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === "string") out[k] = v;
      }
      return out;
    }
  } catch {
    // ignore
  }
  return {};
}

export function QrBuilder({ initial, shortDomain, shortUrlBase }: { initial?: Initial; shortDomain: string; shortUrlBase: string }) {
  const editing = !!initial?.id;
  const locked = !!initial?.locked;
  const initialPayload = parsePayload(initial?.payloadJson);

  const [name, setName] = useState(initial?.name ?? "");
  const [type, setType] = useState<QrType>(initial?.type ?? "dynamic");
  const [contentType, setContentType] = useState<ContentType>(initial?.contentType ?? "url");

  const [urlValue, setUrlValue] = useState(
    initial?.contentType === "url" ? initialPayload.url ?? initial?.targetUrl ?? "" : initialPayload.url ?? ""
  );
  const [textValue, setTextValue] = useState(
    initial?.contentType === "text" ? initialPayload.text ?? initial?.targetUrl ?? "" : initialPayload.text ?? ""
  );
  const [wifi, setWifi] = useState({
    ssid: initialPayload.ssid ?? "",
    password: initialPayload.password ?? "",
    encryption: initialPayload.encryption ?? "WPA",
    hidden: initialPayload.hidden ?? "false",
  });
  const [email, setEmail] = useState({
    email: initialPayload.email ?? "",
    subject: initialPayload.subject ?? "",
  });
  const [phone, setPhone] = useState({ phone: initialPayload.phone ?? "" });
  const [sms, setSms] = useState({
    phone: initialPayload.phone ?? "",
    message: initialPayload.message ?? "",
  });
  const [whatsapp, setWhatsapp] = useState({
    phone: initialPayload.phone ?? "",
    message: initialPayload.message ?? "",
  });
  const [vcard, setVcard] = useState({
    fullName: initialPayload.fullName ?? "",
    organization: initialPayload.organization ?? "",
    title: initialPayload.title ?? "",
    phone: initialPayload.phone ?? "",
    email: initialPayload.email ?? "",
    url: initialPayload.url ?? "",
  });

  const [fgColor, setFgColor] = useState(initial?.fgColor ?? "#000000");
  const [bgColor, setBgColor] = useState(initial?.bgColor ?? "#FFFFFF");
  const [dotStyle, setDotStyle] = useState<DotStyle>(initial?.dotStyle ?? "square");
  const [cornerStyle, setCornerStyle] = useState<CornerStyle>(initial?.cornerStyle ?? "square");
  const [errorLevel, setErrorLevel] = useState<"L" | "M" | "Q" | "H">(initial?.errorLevel ?? "H");
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(initial?.logoDataUrl ?? null);
  const [logoSize, setLogoSize] = useState<number>(initial?.logoSize ?? 20);
  const [logoPadding, setLogoPadding] = useState<number>(initial?.logoPadding ?? 12);
  const [logoRadius, setLogoRadius] = useState<number>(initial?.logoRadius ?? 20);
  const [logoBgMode, setLogoBgMode] = useState<LogoBgMode>(resolveBgMode(initial?.logoBgColor));
  const [logoBgCustom, setLogoBgCustom] = useState<string>(
    initial?.logoBgColor && resolveBgMode(initial?.logoBgColor) === "custom" ? initial.logoBgColor : "#FFFFFF"
  );

  const [customShortCode, setCustomShortCode] = useState(initial?.shortCode ?? "");

  const initialExpires =
    initial?.expiresAt instanceof Date
      ? initial.expiresAt.toISOString().slice(0, 10)
      : typeof initial?.expiresAt === "string"
        ? initial.expiresAt.slice(0, 10)
        : "";
  const [expiresAt, setExpiresAt] = useState(initialExpires);
  const [scanLimit, setScanLimit] = useState(initial?.scanLimit ? String(initial.scanLimit) : "");
  const [password, setPassword] = useState("");
  const [removePassword, setRemovePassword] = useState(false);
  const [useBrandedLanding, setUseBrandedLanding] = useState(initial?.useBrandedLanding ?? false);
  const [brandedLandingMessage, setBrandedLandingMessage] = useState(initial?.brandedLandingMessage ?? "");
  const [brandedLandingButton, setBrandedLandingButton] = useState(initial?.brandedLandingButton ?? "");
  const [targetUrlB, setTargetUrlB] = useState(initial?.targetUrlB ?? "");
  const [splitB, setSplitB] = useState(initial?.splitB ? String(initial.splitB) : "50");

  const [feedbackPublicUrl, setFeedbackPublicUrl] = useState(initial?.feedbackPublicUrl ?? "");
  const [feedbackHeading, setFeedbackHeading] = useState(initial?.feedbackHeading ?? "");
  const [feedbackThankYou, setFeedbackThankYou] = useState(initial?.feedbackThankYou ?? "");
  const [feedbackCtaLabel, setFeedbackCtaLabel] = useState(initial?.feedbackCtaLabel ?? "");
  const [feedbackCollectContact, setFeedbackCollectContact] = useState(initial?.feedbackCollectContact ?? true);

  const [utmSource, setUtmSource] = useState(initial?.utmSource ?? "");
  const [utmMedium, setUtmMedium] = useState(initial?.utmMedium ?? "");
  const [utmCampaign, setUtmCampaign] = useState(initial?.utmCampaign ?? "");
  const [utmTerm, setUtmTerm] = useState(initial?.utmTerm ?? "");
  const [utmContent, setUtmContent] = useState(initial?.utmContent ?? "");

  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const logoBgColor = useMemo<string | null>(() => {
    switch (logoBgMode) {
      case "match":
        return null;
      case "white":
        return "#FFFFFF";
      case "transparent":
        return "transparent";
      case "custom":
        return logoBgCustom;
    }
  }, [logoBgMode, logoBgCustom]);

  const payload = useMemo<Record<string, string | undefined>>(() => {
    switch (contentType) {
      case "url":
        return { url: urlValue };
      case "text":
        return { text: textValue };
      case "wifi":
        return wifi;
      case "email":
        return email;
      case "phone":
        return phone;
      case "sms":
        return sms;
      case "whatsapp":
        return whatsapp;
      case "vcard":
        return vcard;
      case "feedback":
        return {};
    }
  }, [contentType, urlValue, textValue, wifi, email, phone, sms, whatsapp, vcard]);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        setPreviewLoading(true);
        const res = await fetch("/api/qr/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type,
            contentType,
            payload,
            shortDomain,
            previewCode: initial?.shortCode ?? "preview",
            fgColor,
            bgColor,
            dotStyle,
            cornerStyle,
            errorLevel,
            logoDataUrl,
            logoSize,
            logoPadding,
            logoRadius,
            logoBgColor,
            size: 512,
          }),
        });
        if (!res.ok) {
          setPreviewUrl(null);
          return;
        }
        const blob = await res.blob();
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
      } finally {
        setPreviewLoading(false);
      }
    }, 250);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [
    type,
    contentType,
    payload,
    shortDomain,
    fgColor,
    bgColor,
    dotStyle,
    cornerStyle,
    errorLevel,
    logoDataUrl,
    logoSize,
    logoPadding,
    logoRadius,
    logoBgColor,
    initial?.shortCode,
  ]);

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setError("Il logo deve essere sotto 1MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setLogoDataUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Il nome è obbligatorio");
      return;
    }
    const targetUrl = buildEncodedContent({ contentType, payload });
    if (!targetUrl.trim() || targetUrl === "mailto:" || targetUrl === "tel:" || targetUrl === "sms:") {
      setError("Il contenuto è obbligatorio");
      return;
    }
    if (type === "dynamic" && contentType !== "url" && contentType !== "feedback") {
      setError("I QR dinamici supportano solo URL o Feedback (usa Statico per gli altri tipi).");
      return;
    }

    // Strip empty/undefined values from payload before sending
    const cleanPayload: Record<string, string> = {};
    for (const [k, v] of Object.entries(payload)) {
      if (v !== undefined && v !== "") cleanPayload[k] = v;
    }

    startTransition(async () => {
      try {
        const input = {
          name: name.trim(),
          type,
          contentType,
          targetUrl,
          payload: cleanPayload,
          fgColor,
          bgColor,
          dotStyle,
          cornerStyle,
          errorLevel,
          logoDataUrl,
          logoSize,
          logoPadding,
          logoRadius,
          logoBgColor,
          customShortCode:
            type === "dynamic" && customShortCode.trim() && customShortCode.trim() !== (initial?.shortCode ?? "")
              ? customShortCode.trim()
              : null,
          utmSource: utmSource.trim() || null,
          utmMedium: utmMedium.trim() || null,
          utmCampaign: utmCampaign.trim() || null,
          utmTerm: utmTerm.trim() || null,
          utmContent: utmContent.trim() || null,
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
          scanLimit: scanLimit ? parseInt(scanLimit, 10) : null,
          password: removePassword ? "" : password || undefined,
          useBrandedLanding,
          brandedLandingMessage: brandedLandingMessage.trim() || null,
          brandedLandingButton: brandedLandingButton.trim() || null,
          targetUrlB: targetUrlB.trim() || null,
          splitB: targetUrlB.trim() ? parseInt(splitB || "50", 10) : null,
          feedbackPublicUrl: feedbackPublicUrl.trim() || null,
          feedbackHeading: feedbackHeading.trim() || null,
          feedbackThankYou: feedbackThankYou.trim() || null,
          feedbackCtaLabel: feedbackCtaLabel.trim() || null,
          feedbackCollectContact,
        };
        if (editing && initial?.id) {
          await updateQrAction(initial.id, input);
          window.location.reload();
        } else {
          await createQrAction(input);
        }
      } catch (err) {
        // redirect() delle server action lancia NEXT_REDIRECT: va rilanciato, non è un errore
        if (err && typeof err === "object" && "digest" in err && String((err as { digest: string }).digest).startsWith("NEXT_REDIRECT")) {
          throw err;
        }
        setError(err instanceof Error ? err.message : "Qualcosa è andato storto");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="grid lg:grid-cols-[1fr_400px] gap-8">
      <fieldset disabled={locked} className="contents disabled:opacity-70">
      <div className="space-y-6">
        <div className="card p-6">
          <h2 className="font-semibold mb-4">1. Tipo</h2>
          <div className="grid grid-cols-2 gap-3">
            <TypeCard
              active={type === "dynamic"}
              onClick={() => {
                setType("dynamic");
                if (contentType !== "url") setContentType("url");
              }}
              title="Dinamico"
              desc="Modifica la destinazione quando vuoi. Traccia ogni scansione."
              badge="Consigliato"
            />
            <TypeCard
              active={type === "static"}
              onClick={() => {
                setType("static");
                if (contentType === "feedback") setContentType("url");
              }}
              title="Statico"
              desc="Contenuto permanente nel QR. Nessun tracciamento."
            />
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-semibold mb-4">2. Contenuto</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-5">
            {(
              [
                ["url", "URL"],
                ["text", "Testo"],
                ["wifi", "WiFi"],
                ["email", "Email"],
                ["phone", "Telefono"],
                ["sms", "SMS"],
                ["whatsapp", "WhatsApp"],
                ["vcard", "vCard"],
                ["feedback", "Feedback ★"],
              ] as [ContentType, string][]
            ).map(([key, label]) => {
              // feedback è sempre dinamico; gli altri non-url sono disabilitati in modalità dinamica
              const disabled = type === "dynamic" && key !== "url" && key !== "feedback";
              return (
                <button
                  key={key}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    if (key === "feedback") setType("dynamic");
                    setContentType(key);
                  }}
                  className={`px-3 py-2 rounded-lg text-sm border transition-all ${
                    contentType === key
                      ? "bg-accent text-accent-fg border-accent"
                      : "bg-card border-border hover:bg-border/40"
                  } ${disabled ? "opacity-30 cursor-not-allowed" : ""}`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {contentType === "url" && (
            <Field label={type === "dynamic" ? "URL di destinazione (modificabile dopo)" : "URL"}>
              <input
                type="url"
                placeholder="https://esempio.it"
                value={urlValue}
                onChange={(e) => setUrlValue(e.target.value)}
                className="input"
              />
            </Field>
          )}
          {type === "dynamic" && (
            <Field label={editing ? "Short code" : "Short code personalizzato (facoltativo)"}>
              <div className="flex items-center gap-1 font-mono text-sm">
                <span className="text-muted">{(shortUrlBase ?? "").replace(/^https?:\/\//, "")}/q/</span>
                <input
                  type="text"
                  placeholder={editing ? "" : "auto-generato"}
                  value={customShortCode}
                  onChange={(e) => setCustomShortCode(e.target.value)}
                  className="input flex-1"
                  pattern="[A-Za-z0-9_-]{4,30}"
                  title="4-30 caratteri, solo lettere, numeri, _ e -"
                />
              </div>
              <p className="text-xs text-muted mt-1">
                {editing
                  ? "⚠️ Cambiare lo short code cambia l'URL e il disegno del QR: le copie già stampate di QUESTO QR smettono di funzionare."
                  : "Lascia vuoto per generare automaticamente. 4-30 caratteri, solo lettere/numeri/_/-."}
              </p>
            </Field>
          )}
          {contentType === "text" && (
            <Field label="Testo">
              <textarea
                rows={3}
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                className="textarea"
              />
            </Field>
          )}
          {contentType === "wifi" && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Nome rete (SSID)">
                <input
                  className="input"
                  value={wifi.ssid}
                  onChange={(e) => setWifi({ ...wifi, ssid: e.target.value })}
                />
              </Field>
              <Field label="Password">
                <input
                  className="input"
                  value={wifi.password}
                  onChange={(e) => setWifi({ ...wifi, password: e.target.value })}
                />
              </Field>
              <Field label="Crittografia">
                <select
                  className="select"
                  value={wifi.encryption}
                  onChange={(e) => setWifi({ ...wifi, encryption: e.target.value })}
                >
                  <option>WPA</option>
                  <option>WEP</option>
                  <option value="nopass">Nessuna</option>
                </select>
              </Field>
              <Field label="Rete nascosta">
                <select
                  className="select"
                  value={wifi.hidden}
                  onChange={(e) => setWifi({ ...wifi, hidden: e.target.value })}
                >
                  <option value="false">No</option>
                  <option value="true">Sì</option>
                </select>
              </Field>
            </div>
          )}
          {contentType === "email" && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Email">
                <input
                  className="input"
                  type="email"
                  value={email.email}
                  onChange={(e) => setEmail({ ...email, email: e.target.value })}
                />
              </Field>
              <Field label="Oggetto (facoltativo)">
                <input
                  className="input"
                  value={email.subject}
                  onChange={(e) => setEmail({ ...email, subject: e.target.value })}
                />
              </Field>
            </div>
          )}
          {contentType === "phone" && (
            <Field label="Numero di telefono">
              <input
                className="input"
                value={phone.phone}
                onChange={(e) => setPhone({ phone: e.target.value })}
              />
            </Field>
          )}
          {contentType === "sms" && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Telefono">
                <input className="input" value={sms.phone} onChange={(e) => setSms({ ...sms, phone: e.target.value })} />
              </Field>
              <Field label="Messaggio">
                <input
                  className="input"
                  value={sms.message}
                  onChange={(e) => setSms({ ...sms, message: e.target.value })}
                />
              </Field>
            </div>
          )}
          {contentType === "whatsapp" && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Telefono (con prefisso internazionale)">
                <input
                  className="input"
                  value={whatsapp.phone}
                  onChange={(e) => setWhatsapp({ ...whatsapp, phone: e.target.value })}
                />
              </Field>
              <Field label="Messaggio">
                <input
                  className="input"
                  value={whatsapp.message}
                  onChange={(e) => setWhatsapp({ ...whatsapp, message: e.target.value })}
                />
              </Field>
            </div>
          )}
          {contentType === "vcard" && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Nome completo">
                <input className="input" value={vcard.fullName} onChange={(e) => setVcard({ ...vcard, fullName: e.target.value })} />
              </Field>
              <Field label="Azienda">
                <input className="input" value={vcard.organization} onChange={(e) => setVcard({ ...vcard, organization: e.target.value })} />
              </Field>
              <Field label="Ruolo">
                <input className="input" value={vcard.title} onChange={(e) => setVcard({ ...vcard, title: e.target.value })} />
              </Field>
              <Field label="Telefono">
                <input className="input" value={vcard.phone} onChange={(e) => setVcard({ ...vcard, phone: e.target.value })} />
              </Field>
              <Field label="Email">
                <input className="input" value={vcard.email} onChange={(e) => setVcard({ ...vcard, email: e.target.value })} />
              </Field>
              <Field label="Sito web">
                <input className="input" value={vcard.url} onChange={(e) => setVcard({ ...vcard, url: e.target.value })} />
              </Field>
            </div>
          )}
          {contentType === "feedback" && (
            <div className="rounded-xl border border-border bg-bg/40 p-4 space-y-3">
              <p className="text-xs text-muted leading-relaxed">
                Chi scansiona vede una pagina con valutazione a stelle e commento. Ogni recensione viene salvata e ti
                arriva via email. Dopo l&apos;invio, a <strong>tutti</strong> viene mostrato l&apos;invito a lasciare una
                recensione pubblica (link qui sotto).
              </p>
              <Field label="Titolo della pagina">
                <input
                  className="input"
                  maxLength={120}
                  placeholder="Com'è andata?"
                  value={feedbackHeading}
                  onChange={(e) => setFeedbackHeading(e.target.value)}
                />
              </Field>
              <Field label="Link recensione pubblica (Google, TripAdvisor…)">
                <input
                  className="input"
                  maxLength={2000}
                  placeholder="https://g.page/r/…/review"
                  value={feedbackPublicUrl}
                  onChange={(e) => setFeedbackPublicUrl(e.target.value)}
                />
                <p className="text-xs text-muted mt-1">
                  Lascialo vuoto per raccogliere solo feedback privato (nessun invito pubblico).
                </p>
              </Field>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Testo bottone recensione">
                  <input
                    className="input"
                    maxLength={60}
                    placeholder="Lascia una recensione su Google"
                    value={feedbackCtaLabel}
                    onChange={(e) => setFeedbackCtaLabel(e.target.value)}
                  />
                </Field>
                <Field label="Messaggio di ringraziamento">
                  <input
                    className="input"
                    maxLength={300}
                    placeholder="Grazie per il tuo feedback!"
                    value={feedbackThankYou}
                    onChange={(e) => setFeedbackThankYou(e.target.value)}
                  />
                </Field>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={feedbackCollectContact}
                  onChange={(e) => setFeedbackCollectContact(e.target.checked)}
                  className="accent-accent"
                />
                <span>Chiedi nome ed email (facoltativi) a chi lascia la recensione</span>
              </label>
            </div>
          )}
        </div>

        <div className="card p-6">
          <h2 className="font-semibold mb-4">3. Design</h2>
          <Field label="Nome (interno)">
            <input
              className="input"
              placeholder="Menù estivo, Manifesto evento, Biglietto da visita…"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3 mt-4">
            <Field label="Colore principale">
              <div className="flex items-center gap-2">
                <input type="color" value={fgColor} onChange={(e) => setFgColor(e.target.value)} className="h-9 w-12 rounded border border-border" />
                <input className="input flex-1 font-mono" value={fgColor} onChange={(e) => setFgColor(e.target.value)} />
              </div>
            </Field>
            <Field label="Colore sfondo">
              <div className="flex items-center gap-2">
                <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-9 w-12 rounded border border-border" />
                <input className="input flex-1 font-mono" value={bgColor} onChange={(e) => setBgColor(e.target.value)} />
              </div>
            </Field>
          </div>

          <div className="mt-3">
            <label className="label">Colori predefiniti</label>
            <div className="flex gap-2 flex-wrap">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setFgColor(c)}
                  className="w-8 h-8 rounded-md border border-border hover:scale-110 transition"
                  style={{ background: c }}
                  aria-label={c}
                />
              ))}
            </div>
          </div>

          <div className="mt-5 pt-5 border-t border-border">
            <h3 className="font-medium text-sm mb-3">Forma moduli & occhi</h3>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Stile moduli">
                <div className="grid grid-cols-3 gap-2">
                  {(["square", "rounded", "dots"] as DotStyle[]).map((s) => (
                    <ShapeButton
                      key={s}
                      active={dotStyle === s}
                      onClick={() => setDotStyle(s)}
                      label={s === "square" ? "Quadrato" : s === "rounded" ? "Arrotondato" : "Pallini"}
                      preview={<DotPreview style={s} />}
                    />
                  ))}
                </div>
              </Field>
              <Field label="Stile occhi (angoli)">
                <div className="grid grid-cols-3 gap-2">
                  {(["square", "rounded", "extra-rounded"] as CornerStyle[]).map((s) => (
                    <ShapeButton
                      key={s}
                      active={cornerStyle === s}
                      onClick={() => setCornerStyle(s)}
                      label={s === "square" ? "Quadrato" : s === "rounded" ? "Arrotondato" : "Cerchio"}
                      preview={<EyePreview style={s} />}
                    />
                  ))}
                </div>
              </Field>
            </div>
            <div className="mt-3">
              <Field label="Correzione errori">
                <select className="select" value={errorLevel} onChange={(e) => setErrorLevel(e.target.value as "L" | "M" | "Q" | "H")}>
                  <option value="L">Bassa (7%)</option>
                  <option value="M">Media (15%)</option>
                  <option value="Q">Alta (25%)</option>
                  <option value="H">Massima (30%) — consigliata con logo</option>
                </select>
              </Field>
            </div>
          </div>

          <div className="mt-5 pt-5 border-t border-border">
            <h3 className="font-medium text-sm mb-3">Logo al centro</h3>
            <div className="flex items-center gap-3">
              {logoDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoDataUrl} alt="logo" className="w-12 h-12 rounded border border-border object-contain bg-white" />
              ) : (
                <div className="w-12 h-12 rounded border border-dashed border-border flex items-center justify-center text-muted text-xs">
                  Nessuno
                </div>
              )}
              <label className="btn btn-secondary cursor-pointer">
                Carica logo
                <input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" className="hidden" onChange={handleLogoUpload} />
              </label>
              {logoDataUrl && (
                <button type="button" onClick={() => setLogoDataUrl(null)} className="btn btn-ghost text-red-500">
                  Rimuovi
                </button>
              )}
            </div>

            {logoDataUrl && (
              <div className="mt-5 space-y-4">
                <div>
                  <label className="label flex items-center justify-between">
                    <span>Dimensione logo</span>
                    <span className="text-muted font-mono text-xs">{logoSize}%</span>
                  </label>
                  <input
                    type="range"
                    min={10}
                    max={35}
                    value={logoSize}
                    onChange={(e) => setLogoSize(parseInt(e.target.value, 10))}
                    className="w-full accent-accent"
                  />
                </div>
                <div>
                  <label className="label flex items-center justify-between">
                    <span>Padding interno</span>
                    <span className="text-muted font-mono text-xs">{logoPadding}%</span>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={30}
                    value={logoPadding}
                    onChange={(e) => setLogoPadding(parseInt(e.target.value, 10))}
                    className="w-full accent-accent"
                  />
                  <p className="text-xs text-muted mt-1">Spazio tra il logo e la cornice di sfondo.</p>
                </div>
                <div>
                  <label className="label flex items-center justify-between">
                    <span>Arrotondamento bordi</span>
                    <span className="text-muted font-mono text-xs">{logoRadius}%</span>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    value={logoRadius}
                    onChange={(e) => setLogoRadius(parseInt(e.target.value, 10))}
                    className="w-full accent-accent"
                  />
                  <p className="text-xs text-muted mt-1">0 = quadrato, 50 = cerchio perfetto.</p>
                </div>
                <div>
                  <label className="label">Sfondo cornice logo</label>
                  <div className="grid grid-cols-4 gap-2">
                    <BgModeButton
                      active={logoBgMode === "match"}
                      onClick={() => setLogoBgMode("match")}
                      label="Sfondo QR"
                      swatch={bgColor}
                    />
                    <BgModeButton
                      active={logoBgMode === "white"}
                      onClick={() => setLogoBgMode("white")}
                      label="Bianco"
                      swatch="#FFFFFF"
                    />
                    <BgModeButton
                      active={logoBgMode === "transparent"}
                      onClick={() => setLogoBgMode("transparent")}
                      label="Trasparente"
                      transparent
                    />
                    <BgModeButton
                      active={logoBgMode === "custom"}
                      onClick={() => setLogoBgMode("custom")}
                      label="Custom"
                      swatch={logoBgCustom}
                    />
                  </div>
                  {logoBgMode === "custom" && (
                    <div className="flex items-center gap-2 mt-2">
                      <input
                        type="color"
                        value={logoBgCustom}
                        onChange={(e) => setLogoBgCustom(e.target.value)}
                        className="h-9 w-12 rounded border border-border"
                      />
                      <input
                        className="input flex-1 font-mono"
                        value={logoBgCustom}
                        onChange={(e) => setLogoBgCustom(e.target.value)}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {type === "dynamic" && (
          <div className="card p-6">
            <h2 className="font-semibold mb-1">4. Limiti (opzionale)</h2>
            <p className="text-xs text-muted mb-4">
              Imposta una scadenza o un numero massimo di scansioni. Oltre questi limiti il QR mostra una pagina di errore senza fare redirect.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="expires_at">Scade il</label>
                <input
                  id="expires_at"
                  type="date"
                  className="input"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                />
                <p className="text-xs text-muted mt-1">Lascia vuoto per nessuna scadenza</p>
              </div>
              <div>
                <label className="label" htmlFor="scan_limit">Limite scansioni</label>
                <input
                  id="scan_limit"
                  type="number"
                  min={1}
                  step={1}
                  placeholder="es. 500"
                  className="input"
                  value={scanLimit}
                  onChange={(e) => setScanLimit(e.target.value)}
                />
                <p className="text-xs text-muted mt-1">Lascia vuoto per nessun limite</p>
              </div>
              {contentType !== "feedback" && (
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="qr_password">
                    Password (richiesta a ogni scansione)
                  </label>
                  <input
                    id="qr_password"
                    type="password"
                    placeholder={initial?.hasPassword ? "•••••• (impostata) — scrivi per cambiare" : "lascia vuoto per nessuna password"}
                    className="input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    minLength={4}
                  />
                  {initial?.hasPassword && (
                    <label className="flex items-center gap-2 mt-2 text-xs">
                      <input
                        type="checkbox"
                        checked={removePassword}
                        onChange={(e) => setRemovePassword(e.target.checked)}
                        className="accent-accent"
                      />
                      <span>Rimuovi la password esistente</span>
                    </label>
                  )}
                  <p className="text-xs text-muted mt-1">
                    Se impostata, chi scansiona vedrà una pagina di sblocco e dovrà inserire la password prima del redirect. Minimo 4 caratteri.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {type === "dynamic" && contentType !== "feedback" && (
          <div className="card p-6">
            <div className="flex items-start gap-3 mb-3">
              <input
                id="branded_landing"
                type="checkbox"
                checked={useBrandedLanding}
                onChange={(e) => setUseBrandedLanding(e.target.checked)}
                className="mt-1 accent-accent"
              />
              <div className="flex-1">
                <label htmlFor="branded_landing" className="font-semibold cursor-pointer">
                  5. Landing brandizzata intermedia
                </label>
                <p className="text-xs text-muted mt-1">
                  Prima del redirect mostra una pagina con il logo e il nome del QR per ~1.5s.
                  Brandizza l&apos;esperienza e riduce la percezione del dominio breve.
                </p>
              </div>
            </div>
            {useBrandedLanding && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-7">
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="bl_message">
                    Messaggio (opzionale)
                  </label>
                  <input
                    id="bl_message"
                    type="text"
                    maxLength={200}
                    placeholder="es. Stai per essere reindirizzato al nostro sito"
                    className="input"
                    value={brandedLandingMessage}
                    onChange={(e) => setBrandedLandingMessage(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label" htmlFor="bl_button">
                    Testo bottone (opzionale)
                  </label>
                  <input
                    id="bl_button"
                    type="text"
                    maxLength={40}
                    placeholder='default: "Continua"'
                    className="input"
                    value={brandedLandingButton}
                    onChange={(e) => setBrandedLandingButton(e.target.value)}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {type === "dynamic" && contentType === "url" && (
          <div className="card p-6">
            <h2 className="font-semibold mb-1">6. A/B testing (opzionale)</h2>
            <p className="text-xs text-muted mb-4">
              Specifica una seconda destinazione e la percentuale di traffico che ci va. Ogni scansione viene
              tracciata con la variante mostrata (A o B), così puoi confrontare conversioni.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-3">
              <div>
                <label className="label" htmlFor="target_url_b">URL variante B</label>
                <input
                  id="target_url_b"
                  type="url"
                  placeholder="https://destinazione-alternativa.it"
                  className="input"
                  value={targetUrlB}
                  onChange={(e) => setTargetUrlB(e.target.value)}
                />
              </div>
              <div>
                <label className="label" htmlFor="split_b">% verso B</label>
                <input
                  id="split_b"
                  type="number"
                  min={1}
                  max={99}
                  className="input"
                  value={splitB}
                  onChange={(e) => setSplitB(e.target.value)}
                  disabled={!targetUrlB.trim()}
                />
                <p className="text-xs text-muted mt-1">1-99 (default 50)</p>
              </div>
            </div>
          </div>
        )}

        {type === "dynamic" && contentType === "url" && (
          <div className="card p-6">
            <h2 className="font-semibold mb-1">7. Tracking UTM (opzionale)</h2>
            <p className="text-xs text-muted mb-4">
              Parametri UTM appesi automaticamente all&apos;URL di destinazione al momento del redirect. Utili se hai Google Analytics o Meta Ads sul sito di destinazione.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="utm_source">utm_source</label>
                <input id="utm_source" className="input" placeholder="qr-volantino" value={utmSource} onChange={(e) => setUtmSource(e.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="utm_medium">utm_medium</label>
                <input id="utm_medium" className="input" placeholder="print" value={utmMedium} onChange={(e) => setUtmMedium(e.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="utm_campaign">utm_campaign</label>
                <input id="utm_campaign" className="input" placeholder="primavera-2026" value={utmCampaign} onChange={(e) => setUtmCampaign(e.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="utm_term">utm_term <span className="text-muted font-normal">(facoltativo)</span></label>
                <input id="utm_term" className="input" value={utmTerm} onChange={(e) => setUtmTerm(e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="utm_content">utm_content <span className="text-muted font-normal">(facoltativo, es. variante A/B)</span></label>
                <input id="utm_content" className="input" value={utmContent} onChange={(e) => setUtmContent(e.target.value)} />
              </div>
            </div>
            <p className="text-xs text-muted mt-3">
              I parametri esistenti nell&apos;URL di destinazione hanno la precedenza (non vengono sovrascritti).
            </p>
          </div>
        )}

        {error && (
          <div className="text-sm p-3 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400">{error}</div>
        )}

        <div className="flex items-center gap-3">
          <button type="submit" disabled={pending} className="btn btn-primary px-6 py-2.5">
            {pending ? "Salvataggio…" : editing ? "Salva modifiche" : "Crea QR code"}
          </button>
          {editing && (
            <a href="/dashboard" className="btn btn-ghost">
              Annulla
            </a>
          )}
        </div>
      </div>

      <aside className="lg:sticky lg:top-20 h-fit">
        <div className="card p-6">
          <h3 className="font-semibold mb-4">Anteprima live</h3>
          <div className="aspect-square rounded-xl overflow-hidden border border-border flex items-center justify-center bg-white relative checker-bg">
            {previewLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/60 backdrop-blur-sm z-10">
                <div className="w-6 h-6 rounded-full border-2 border-accent border-t-transparent animate-spin" />
              </div>
            )}
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt="Anteprima QR" className="w-full h-full object-contain" />
            ) : (
              <span className="text-muted text-sm">Inserisci un contenuto per l&apos;anteprima</span>
            )}
          </div>
          {type === "dynamic" && (
            <p className="text-xs text-muted mt-3 text-center font-mono break-all">
              {(shortUrlBase ?? "").replace(/^https?:\/\//, "")}/q/{initial?.shortCode ?? "[auto]"}
            </p>
          )}
        </div>
      </aside>
      </fieldset>
    </form>
  );
}

function TypeCard({
  active,
  onClick,
  title,
  desc,
  badge,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  desc: string;
  badge?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left p-4 rounded-xl border transition-all ${
        active ? "border-accent bg-accent/5 ring-2 ring-accent/20" : "border-border hover:border-accent/40"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="font-semibold">{title}</span>
        {badge && <span className="badge badge-success">{badge}</span>}
      </div>
      <p className="text-xs text-muted mt-2 leading-relaxed">{desc}</p>
    </button>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-3 last:mb-0">
      <label className="label">{label}</label>
      {children}
    </div>
  );
}

function ShapeButton({
  active,
  onClick,
  label,
  preview,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  preview: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center gap-1 p-2 rounded-lg border text-xs transition-all ${
        active ? "border-accent bg-accent/5 ring-1 ring-accent/30" : "border-border hover:bg-border/40"
      }`}
    >
      <div className="w-8 h-8 flex items-center justify-center">{preview}</div>
      <span>{label}</span>
    </button>
  );
}

function DotPreview({ style }: { style: DotStyle }) {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28">
      {[
        [4, 4],
        [14, 4],
        [4, 14],
        [14, 14],
      ].map(([x, y], i) =>
        style === "dots" ? (
          <circle key={i} cx={x! + 5} cy={y! + 5} r="4.5" fill="currentColor" />
        ) : (
          <rect
            key={i}
            x={x}
            y={y}
            width="10"
            height="10"
            rx={style === "rounded" ? 3 : 0}
            ry={style === "rounded" ? 3 : 0}
            fill="currentColor"
          />
        )
      )}
    </svg>
  );
}

function EyePreview({ style }: { style: CornerStyle }) {
  const r = style === "square" ? 0 : style === "rounded" ? 4 : 10;
  const rInner = style === "square" ? 0 : style === "rounded" ? 2 : 5;
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <rect x="2" y="2" width="24" height="24" rx={r} ry={r} stroke="currentColor" strokeWidth="3" />
      <rect x="9" y="9" width="10" height="10" rx={rInner} ry={rInner} fill="currentColor" />
    </svg>
  );
}

function BgModeButton({
  active,
  onClick,
  label,
  swatch,
  transparent,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  swatch?: string;
  transparent?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center gap-1 p-2 rounded-lg border text-xs transition-all ${
        active ? "border-accent bg-accent/5 ring-1 ring-accent/30" : "border-border hover:bg-border/40"
      }`}
    >
      <div
        className={`w-6 h-6 rounded border border-border ${transparent ? "checker-bg" : ""}`}
        style={!transparent && swatch ? { background: swatch } : undefined}
      />
      <span>{label}</span>
    </button>
  );
}
