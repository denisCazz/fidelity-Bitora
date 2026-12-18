"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AcceptInvite({ token, email, hasAccount }: { token: string; email: string; hasAccount: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    const res = await fetch("/api/invites/accept", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, name: form.get("name") ?? "", password: form.get("password"), acceptTerms: form.get("acceptTerms") === "on" }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Operazione non riuscita");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="panel space-y-4">
      <p className="text-sm text-muted">
        Account: <strong className="text-slate-900">{email}</strong>
      </p>
      {!hasAccount ? (
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Il tuo nome</span>
          <input name="name" required minLength={2} maxLength={120} className="input" autoComplete="name" />
        </label>
      ) : null}
      <label className="block">
        <span className="mb-1 block text-sm font-medium">{hasAccount ? "La tua password" : "Scegli una password"}</span>
        <input
          name="password"
          type="password"
          required
          minLength={hasAccount ? 1 : 8}
          autoComplete={hasAccount ? "current-password" : "new-password"}
          className="input"
        />
      </label>
      {!hasAccount ? (
        <label className="flex items-start gap-3 text-sm text-muted">
          <input type="checkbox" name="acceptTerms" required className="mt-1 size-4 shrink-0" />
          <span>
            Accetto i <a href="/termini" target="_blank" className="text-cta underline">Termini di servizio</a> e ho letto
            l&apos;<a href="/privacy" target="_blank" className="text-cta underline">Informativa privacy</a>.
          </span>
        </label>
      ) : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <button type="submit" disabled={busy} className="btn btn-primary w-full">
        {busy ? "Attendi…" : "Accetta l'invito"}
      </button>
    </form>
  );
}
