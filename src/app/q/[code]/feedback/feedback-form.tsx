"use client";

import { useState, useTransition } from "react";
import { submitReviewAction } from "./actions";

type Props = {
  code: string;
  collectContact: boolean;
  accentColor: string;
  defaultThankYou: string;
};

export function FeedbackForm({ code, collectContact, accentColor, defaultThankYou }: Props) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState<null | {
    publicUrl: string | null;
    ctaLabel: string | null;
    thankYou: string;
  }>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (rating < 1) {
      setError("Seleziona da 1 a 5 stelle.");
      return;
    }
    startTransition(async () => {
      const res = await submitReviewAction({
        code,
        rating,
        comment: comment.trim() || null,
        name: collectContact ? name.trim() || null : null,
        email: collectContact ? email.trim() || null : null,
      });
      if (!res.ok) {
        setError(res.error ?? "Qualcosa è andato storto. Riprova.");
        return;
      }
      setDone({
        publicUrl: res.publicUrl ?? null,
        ctaLabel: res.ctaLabel ?? null,
        thankYou: res.thankYou ?? defaultThankYou,
      });
    });
  }

  if (done) {
    return (
      <div className="text-center">
        <div
          className="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center text-3xl"
          style={{ background: `${accentColor}1a`, color: accentColor }}
        >
          ✓
        </div>
        <h2 className="text-xl font-bold" style={{ color: "#04081a" }}>
          {done.thankYou}
        </h2>
        {done.publicUrl ? (
          <>
            <p className="text-sm mt-2" style={{ color: "#555" }}>
              Ti va di aiutarci lasciando una recensione pubblica? Bastano 10 secondi.
            </p>
            <a
              href={done.publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn mt-5 w-full text-white"
              style={{ background: accentColor }}
            >
              {done.ctaLabel || "Lascia una recensione"} →
            </a>
          </>
        ) : (
          <p className="text-sm mt-2" style={{ color: "#555" }}>
            Il tuo riscontro è prezioso per noi.
          </p>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="text-center">
      <div
        className="flex items-center justify-center gap-1.5 mb-5"
        role="radiogroup"
        aria-label="Valutazione da 1 a 5 stelle"
      >
        {[1, 2, 3, 4, 5].map((n) => {
          const filled = (hover || rating) >= n;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} ${n === 1 ? "stella" : "stelle"}`}
              onMouseEnter={() => setHover(n)}
              onMouseLeave={() => setHover(0)}
              onClick={() => setRating(n)}
              className="transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 rounded"
              style={{ color: filled ? "#F59E0B" : "#d4d4d4", lineHeight: 1 }}
            >
              <svg width="40" height="40" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
            </button>
          );
        })}
      </div>

      <textarea
        rows={3}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Lascia un commento (facoltativo)…"
        className="textarea w-full text-left"
        maxLength={2000}
      />

      {collectContact && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 text-left">
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nome (facoltativo)"
            maxLength={120}
            autoComplete="name"
          />
          <input
            className="input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email (facoltativo)"
            maxLength={160}
            autoComplete="email"
          />
        </div>
      )}

      {error && <p className="text-sm text-red-600 mt-3">{error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="btn mt-5 w-full text-white disabled:opacity-60"
        style={{ background: accentColor }}
      >
        {pending ? "Invio…" : "Invia valutazione"}
      </button>
    </form>
  );
}
