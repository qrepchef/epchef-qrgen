import { Resend } from "resend";

const resendKey = process.env.RESEND_API_KEY;
const from = process.env.EMAIL_FROM ?? "QRGen <onboarding@resend.dev>";
const appUrl = process.env.APP_URL ?? process.env.NEXTAUTH_URL ?? "http://localhost:3000";

const client = resendKey ? new Resend(resendKey) : null;

type SendArgs = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export async function sendEmail(args: SendArgs): Promise<{ ok: boolean; reason?: string }> {
  if (!client) {
    console.warn("[email] RESEND_API_KEY non configurata — email NON inviata.");
    console.warn(`[email] to=${args.to} subject="${args.subject}"`);
    console.warn(`[email] body (text/preview):\n${args.text ?? args.html.slice(0, 500)}`);
    return { ok: false, reason: "no-api-key" };
  }
  try {
    const result = await client.emails.send({ from, to: args.to, subject: args.subject, html: args.html, text: args.text });
    if (result.error) {
      console.error("[email] Resend error:", result.error);
      return { ok: false, reason: result.error.message };
    }
    return { ok: true };
  } catch (e) {
    console.error("[email] send failed:", e);
    return { ok: false, reason: e instanceof Error ? e.message : "unknown" };
  }
}

function shell(title: string, body: string): string {
  return `<!doctype html>
<html lang="it"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background:#f6f5f1;font-family:-apple-system,'Segoe UI',Roboto,sans-serif;color:#04081a;">
  <div style="max-width:560px;margin:0 auto;padding:32px 16px;">
    <div style="background:#ffffff;border:1px solid #dedede;border-radius:14px;padding:28px;">
      <div style="font-weight:700;font-size:18px;color:#002252;margin-bottom:20px;">QRGen</div>
      ${body}
    </div>
    <p style="text-align:center;color:#71727b;font-size:12px;margin-top:20px;">
      Hai ricevuto questa email perché hai un account su <a href="${appUrl}" style="color:#002252;">${appUrl.replace(/^https?:\/\//, "")}</a>.
    </p>
  </div>
</body></html>`;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function welcomeEmail(toEmail: string, name?: string | null): SendArgs {
  const greeting = name ? `Ciao ${escapeHtml(name)},` : "Ciao,";
  const html = shell(
    "Benvenuto su QRGen",
    `
      <h1 style="margin:0 0 12px;font-size:22px;color:#04081a;">Benvenuto su QRGen 🎉</h1>
      <p style="margin:0 0 16px;line-height:1.5;color:#04081a;">${greeting}</p>
      <p style="margin:0 0 16px;line-height:1.5;color:#04081a;">
        Il tuo account è stato creato con successo. Ora puoi generare QR code dinamici,
        modificare la destinazione in qualsiasi momento e monitorare ogni scansione.
      </p>
      <p style="margin:24px 0;">
        <a href="${appUrl}/dashboard" style="display:inline-block;background:#002252;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:600;">Vai al dashboard</a>
      </p>
      <p style="margin:0;line-height:1.5;color:#71727b;font-size:13px;">
        Domande? Rispondi a questa email.
      </p>
    `
  );
  const text = `${greeting}\n\nBenvenuto su QRGen! Il tuo account è pronto: ${appUrl}/dashboard`;
  return { to: toEmail, subject: "Benvenuto su QRGen", html, text };
}

export function registrationReceivedEmail(toEmail: string, name?: string | null): SendArgs {
  const greeting = name ? `Ciao ${escapeHtml(name)},` : "Ciao,";
  const html = shell(
    "Registrazione ricevuta",
    `
      <h1 style="margin:0 0 12px;font-size:22px;color:#04081a;">Registrazione ricevuta</h1>
      <p style="margin:0 0 16px;line-height:1.5;color:#04081a;">${greeting}</p>
      <p style="margin:0 0 16px;line-height:1.5;color:#04081a;">
        Abbiamo ricevuto la tua registrazione su QRGen. Il tuo account è <strong>in attesa di approvazione</strong>
        da parte dell'amministratore.
      </p>
      <p style="margin:0 0 16px;line-height:1.5;color:#04081a;">
        Ti invieremo un'altra email appena sarà attivo: a quel punto potrai accedere normalmente.
      </p>
    `
  );
  const text = `${greeting}\n\nRegistrazione ricevuta su QRGen. Il tuo account è in attesa di approvazione: ti avviseremo via email appena sarà attivo.`;
  return { to: toEmail, subject: "Registrazione ricevuta — in attesa di approvazione", html, text };
}

export function accountApprovedEmail(toEmail: string, name?: string | null): SendArgs {
  const greeting = name ? `Ciao ${escapeHtml(name)},` : "Ciao,";
  const html = shell(
    "Account attivato",
    `
      <h1 style="margin:0 0 12px;font-size:22px;color:#04081a;">Il tuo account è attivo</h1>
      <p style="margin:0 0 16px;line-height:1.5;color:#04081a;">${greeting}</p>
      <p style="margin:0 0 16px;line-height:1.5;color:#04081a;">
        Il tuo account QRGen è stato <strong>approvato</strong>. Ora puoi accedere e iniziare a generare i tuoi QR code.
      </p>
      <p style="margin:24px 0;">
        <a href="${appUrl}/login" style="display:inline-block;background:#002252;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:600;">Accedi ora</a>
      </p>
    `
  );
  const text = `${greeting}\n\nIl tuo account QRGen è stato approvato. Accedi qui: ${appUrl}/login`;
  return { to: toEmail, subject: "Il tuo account QRGen è attivo", html, text };
}

export function newRegistrationAdminEmail(toEmail: string, newUserEmail: string, newUserName?: string | null): SendArgs {
  const html = shell(
    "Nuova registrazione da approvare",
    `
      <h1 style="margin:0 0 12px;font-size:22px;color:#04081a;">Nuova registrazione da approvare</h1>
      <p style="margin:0 0 16px;line-height:1.5;color:#04081a;">
        Un nuovo utente si è registrato ed è in attesa della tua approvazione:
      </p>
      <table style="font-size:14px;margin:0 0 16px;border-collapse:collapse;">
        <tr><td style="color:#71727b;padding:2px 8px 2px 0;">Email</td><td><strong>${escapeHtml(newUserEmail)}</strong></td></tr>
        ${newUserName ? `<tr><td style="color:#71727b;padding:2px 8px 2px 0;">Nome</td><td>${escapeHtml(newUserName)}</td></tr>` : ""}
      </table>
      <p style="margin:24px 0;">
        <a href="${appUrl}/admin/users" style="display:inline-block;background:#002252;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:600;">Gestisci le approvazioni</a>
      </p>
    `
  );
  const text = `Nuova registrazione da approvare su QRGen: ${newUserEmail}${newUserName ? ` (${newUserName})` : ""}\n\nApprova qui: ${appUrl}/admin/users`;
  return { to: toEmail, subject: `Nuova registrazione da approvare — ${newUserEmail}`, html, text };
}

export function reviewNotificationEmail(args: {
  toEmail: string;
  qrName: string;
  rating: number;
  comment?: string | null;
  reviewerName?: string | null;
  reviewerEmail?: string | null;
  detailUrl: string;
}): SendArgs {
  const { toEmail, qrName, rating, comment, reviewerName, reviewerEmail, detailUrl } = args;
  const safeRating = Math.max(1, Math.min(5, Math.round(rating)));
  const starsHtml =
    `<span style="color:#F59E0B;letter-spacing:2px;">${"★".repeat(safeRating)}</span>` +
    `<span style="color:#d4d4d4;letter-spacing:2px;">${"★".repeat(5 - safeRating)}</span>`;
  const low = safeRating <= 2;
  const contactRows = [
    reviewerName ? `<tr><td style="color:#71727b;padding:2px 8px 2px 0;">Nome</td><td>${escapeHtml(reviewerName)}</td></tr>` : "",
    reviewerEmail
      ? `<tr><td style="color:#71727b;padding:2px 8px 2px 0;">Email</td><td><a href="mailto:${escapeHtml(reviewerEmail)}" style="color:#002252;">${escapeHtml(reviewerEmail)}</a></td></tr>`
      : "",
  ]
    .filter(Boolean)
    .join("");

  const html = shell(
    `Nuova recensione — ${qrName}`,
    `
      <h1 style="margin:0 0 4px;font-size:22px;color:#04081a;">Nuova recensione ricevuta</h1>
      <p style="margin:0 0 16px;line-height:1.5;color:#71727b;font-size:14px;">QR: <strong style="color:#04081a;">${escapeHtml(qrName)}</strong></p>
      <div style="font-size:26px;line-height:1;margin:0 0 6px;">${starsHtml}</div>
      <p style="margin:0 0 16px;color:#71727b;font-size:13px;">${safeRating}/5${low ? " · valutazione bassa, valuta di ricontattare il cliente" : ""}</p>
      ${
        comment
          ? `<blockquote style="margin:0 0 16px;padding:12px 16px;background:#f6f5f1;border-left:3px solid #002252;border-radius:6px;line-height:1.5;color:#04081a;">${escapeHtml(comment)}</blockquote>`
          : `<p style="margin:0 0 16px;color:#71727b;font-style:italic;">Nessun commento lasciato.</p>`
      }
      ${contactRows ? `<table style="font-size:13px;margin:0 0 16px;border-collapse:collapse;">${contactRows}</table>` : ""}
      <p style="margin:24px 0 0;">
        <a href="${detailUrl}" style="display:inline-block;background:#002252;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:600;">Vedi tutte le recensioni</a>
      </p>
    `
  );
  const text = `Nuova recensione su "${qrName}": ${safeRating}/5\n${comment ? `\n"${comment}"\n` : ""}${
    reviewerName ? `\nNome: ${reviewerName}` : ""
  }${reviewerEmail ? `\nEmail: ${reviewerEmail}` : ""}\n\nDettaglio: ${detailUrl}`;
  return { to: toEmail, subject: `Nuova recensione ${"★".repeat(safeRating)} (${safeRating}/5) — ${qrName}`, html, text };
}

export function passwordResetEmail(toEmail: string, resetUrl: string, name?: string | null): SendArgs {
  const greeting = name ? `Ciao ${escapeHtml(name)},` : "Ciao,";
  const html = shell(
    "Reset della password",
    `
      <h1 style="margin:0 0 12px;font-size:22px;color:#04081a;">Reset della password</h1>
      <p style="margin:0 0 16px;line-height:1.5;color:#04081a;">${greeting}</p>
      <p style="margin:0 0 16px;line-height:1.5;color:#04081a;">
        Abbiamo ricevuto una richiesta di reset della password per il tuo account.
        Clicca il pulsante qui sotto per impostarne una nuova. Il link scade tra <strong>1 ora</strong>.
      </p>
      <p style="margin:24px 0;">
        <a href="${resetUrl}" style="display:inline-block;background:#002252;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:600;">Reimposta password</a>
      </p>
      <p style="margin:0 0 12px;line-height:1.5;color:#71727b;font-size:13px;">
        Se il pulsante non funziona, copia e incolla questo link nel browser:<br>
        <span style="word-break:break-all;color:#04081a;">${resetUrl}</span>
      </p>
      <p style="margin:16px 0 0;line-height:1.5;color:#71727b;font-size:13px;">
        Se non hai richiesto tu il reset puoi ignorare questa email — la tua password non cambierà.
      </p>
    `
  );
  const text = `${greeting}\n\nReset password QRGen — apri questo link (scade in 1h):\n${resetUrl}\n\nSe non hai richiesto tu, ignora.`;
  return { to: toEmail, subject: "Reset password QRGen", html, text };
}
