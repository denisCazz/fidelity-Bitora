"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Profile = { firstName: string; lastName: string; phone: string; birthday: string };

export function ProfileForm({ initial, email }: { initial: Profile; email: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setStatus("");
    const res = await fetch("/api/account/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form.entries())),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setBusy(false);
    setStatus(res.ok ? "Salvato: il nome si aggiorna su tutte le tessere." : (data.error ?? "Salvataggio non riuscito"));
    if (res.ok) router.refresh();
  }

  return (
    <details className="panel">
      <summary className="cursor-pointer font-medium">Il mio profilo</summary>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <p className="text-sm text-muted">Email: {email}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <input name="firstName" required defaultValue={initial.firstName} placeholder="Nome" className="input" />
          <input name="lastName" required defaultValue={initial.lastName} placeholder="Cognome" className="input" />
          <input name="phone" type="tel" defaultValue={initial.phone} placeholder="Telefono" className="input" />
          <input name="birthday" type="date" defaultValue={initial.birthday} className="input" />
        </div>
        <button type="submit" disabled={busy} className="btn btn-dark">
          {busy ? "Salvo…" : "Salva"}
        </button>
        {status ? <p className="text-sm text-muted">{status}</p> : null}
      </form>
    </details>
  );
}
