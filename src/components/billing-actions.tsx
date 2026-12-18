"use client";

import { CreditCard } from "lucide-react";
import { useState } from "react";

/** Pulsanti Stripe: attiva l'abbonamento o gestisci pagamento/disdetta. */
export function BillingActions({ mode, plan, label }: { mode: "checkout" | "portal"; plan?: "monthly" | "yearly"; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function go() {
    setBusy(true);
    setError("");
    const res = await fetch(mode === "checkout" ? "/api/billing/checkout" : "/api/billing/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mode === "checkout" ? { plan: plan ?? "monthly" } : {}),
    });
    const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
    if (!res.ok || !data.url) {
      setBusy(false);
      setError(data.error ?? "Operazione non riuscita");
      return;
    }
    window.location.href = data.url;
  }

  return (
    <div className="space-y-2">
      <button type="button" onClick={go} disabled={busy} className={`btn ${mode === "checkout" ? "btn-primary w-full" : "btn-ghost"}`}>
        <CreditCard className="size-4" />
        {busy ? "Attendi…" : label ?? (mode === "checkout" ? "Attiva l'abbonamento" : "Gestisci pagamento e fatture")}
      </button>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
