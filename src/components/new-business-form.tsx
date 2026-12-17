"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function NewBusinessForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/dashboard/businesses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Creazione non riuscita");
      return;
    }
    router.push("/dashboard/tessera");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="panel space-y-4">
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Nome del negozio</span>
        <input className="input" required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Es. Bar Centrale – Sede di Torino" />
      </label>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <button type="submit" disabled={busy} className="btn btn-primary w-full">
        {busy ? "Creo…" : "Crea negozio"}
      </button>
    </form>
  );
}
