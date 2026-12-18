"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Disdetta (a fine periodo) o annullamento della disdetta. */
export function SubscriptionActions({ canceled, endLabel }: { canceled: boolean; endLabel: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(resume: boolean) {
    if (!resume && !confirm(`Disdire l'abbonamento? Il negozio resta attivo fino al ${endLabel}, poi viene sospeso e non paghi più nulla.`)) return;
    setBusy(true);
    setError("");
    const res = await fetch("/api/billing/cancel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resume }),
    });
    setBusy(false);
    if (!res.ok) {
      setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Operazione non riuscita");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-2">
      {canceled ? (
        <button type="button" disabled={busy} onClick={() => run(true)} className="btn btn-primary">
          {busy ? "Attendi…" : "Annulla la disdetta e resta abbonato"}
        </button>
      ) : (
        <button type="button" disabled={busy} onClick={() => run(false)} className="btn btn-ghost text-red-700">
          {busy ? "Attendi…" : "Disdici l'abbonamento"}
        </button>
      )}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
