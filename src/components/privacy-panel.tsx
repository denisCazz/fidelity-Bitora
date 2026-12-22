"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Download, LogOut, ShieldCheck, Trash2 } from "lucide-react";

type Item = { slug: string; name: string; marketing: boolean };

/** Diritti GDPR del cliente, in autonomia: consensi, uscita dai negozi, esportazione, cancellazione. */
export function PrivacyPanel({ items }: { items: Item[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(items);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");

  async function toggle(item: Item) {
    setBusy(item.slug);
    const res = await fetch(`/api/c/${item.slug}/join`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ marketing: !item.marketing }),
    });
    setBusy(null);
    if (res.ok) setRows((current) => current.map((row) => (row.slug === item.slug ? { ...row, marketing: !row.marketing } : row)));
  }

  async function leave(item: Item) {
    if (!confirm_(`Uscire da ${item.name}? La tessera e i suoi timbri verranno eliminati.`)) return;
    setBusy(item.slug);
    await fetch(`/api/c/${item.slug}/join`, { method: "DELETE" });
    setBusy(null);
    setRows((current) => current.filter((row) => row.slug !== item.slug));
    router.refresh();
  }

  async function deleteAccount() {
    setError("");
    const res = await fetch("/api/account/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm }),
    });
    if (!res.ok) {
      setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Operazione non riuscita");
      return;
    }
    router.push("/tessere?cancellato=1");
    router.refresh();
  }

  return (
    <section id="privacy" className="panel space-y-5">
      <div className="flex items-start gap-3">
        <ShieldCheck className="mt-0.5 size-6 shrink-0 text-cta" />
        <div>
          <h2 className="text-lg font-semibold">Privacy e dati</h2>
          <p className="text-sm text-muted">
            Decidi tu: novità per ogni negozio, uscita da un negozio, copia dei tuoi dati e cancellazione dell&apos;account.
          </p>
        </div>
      </div>

      {rows.length > 0 ? (
        <ul className="divide-y divide-line rounded-xl border border-line">
          {rows.map((item) => (
            <li key={item.slug} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
              <div>
                <p className="font-medium">{item.name}</p>
                <a href={`/c/${item.slug}/privacy`} className="text-xs text-cta underline">
                  Informativa del negozio
                </a>
              </div>
              <div className="flex items-center gap-3">
                <label className="flex cursor-pointer items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={item.marketing}
                    disabled={busy === item.slug}
                    onChange={() => toggle(item)}
                    className="size-4"
                  />
                  Novità e promozioni
                </label>
                <button
                  type="button"
                  disabled={busy === item.slug}
                  onClick={() => leave(item)}
                  className="inline-flex items-center gap-1 text-xs text-muted hover:text-red-600"
                >
                  <LogOut className="size-3.5" />
                  Esci
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <a href="/api/account/export" className="btn btn-ghost text-sm">
          <Download className="size-4" />
          Scarica i miei dati
        </a>
      </div>

      <details className="rounded-xl border border-red-200 p-4">
        <summary className="cursor-pointer text-sm font-medium text-red-700">Cancella il mio account</summary>
        <p className="mt-2 text-sm text-muted">
          Elimina definitivamente l&apos;account, tutte le tessere e i timbri, in tutti i negozi. Non si può annullare.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Scrivi ELIMINA" className="input" />
          <button type="button" onClick={deleteAccount} disabled={confirm !== "ELIMINA"} className="btn shrink-0 bg-red-600 text-white">
            <Trash2 className="size-4" />
            Cancella account
          </button>
        </div>
        {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
      </details>
    </section>
  );
}

function confirm_(message: string) {
  return window.confirm(message);
}
