"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { bulkCreateAction, type BulkResult } from "./actions";

export function BulkForm() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<BulkResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function handleFile(file: File | null) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setText(String(reader.result ?? ""));
    reader.readAsText(file);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    start(async () => {
      try {
        const res = await bulkCreateAction(text);
        setResult(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Errore");
      }
    });
  }

  if (result) {
    return (
      <div className="space-y-4">
        <div className="text-sm p-3 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
          ✅ Creati {result.created.length} QR code.
          {result.errors.length > 0 && <> ⚠️ {result.errors.length} righe con errori.</>}
        </div>

        {result.errors.length > 0 && (
          <details className="border border-border rounded-lg p-3 open:bg-bg-elevated">
            <summary className="cursor-pointer text-sm font-medium">Errori ({result.errors.length})</summary>
            <ul className="text-xs mt-3 space-y-1 font-mono">
              {result.errors.map((e, i) => (
                <li key={i}>
                  Riga {e.row} — &quot;{e.name}&quot;: <span className="text-red-600 dark:text-red-400">{e.error}</span>
                </li>
              ))}
            </ul>
          </details>
        )}

        {result.created.length > 0 && (
          <div className="border border-border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-bg/60 text-left">
                <tr>
                  <th className="p-2 font-medium">Nome</th>
                  <th className="p-2 font-medium">Short code</th>
                  <th className="p-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {result.created.map((c) => (
                  <tr key={c.id} className="border-t border-border">
                    <td className="p-2">{c.name}</td>
                    <td className="p-2 font-mono text-xs">{c.shortCode}</td>
                    <td className="p-2 text-right">
                      <Link href={`/dashboard/${c.id}`} className="text-accent text-xs hover:underline">
                        Apri →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setText("");
            }}
            className="btn btn-secondary"
          >
            Nuova importazione
          </button>
          <Link href="/dashboard" className="btn btn-ghost">
            Vai al dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label">Carica file CSV</label>
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
          className="block w-full text-sm file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-accent file:text-accent-fg file:cursor-pointer"
        />
      </div>
      <div>
        <label className="label" htmlFor="csv">…oppure incolla qui</label>
        <textarea
          id="csv"
          rows={10}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="name,targetUrl,fgColor,bgColor,customShortCode&#10;Esempio,https://esempio.it,,,"
          className="textarea font-mono text-xs"
        />
      </div>
      {error && (
        <div className="text-sm p-3 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400">{error}</div>
      )}
      <button type="submit" disabled={pending || !text.trim()} className="btn btn-primary">
        {pending ? "Importazione…" : "Importa CSV"}
      </button>
    </form>
  );
}
