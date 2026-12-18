"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AcceptTerms({ next }: { next: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="panel space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        const res = await fetch("/api/auth/accept-terms", { method: "POST" });
        setBusy(false);
        if (res.ok) {
          router.push(next);
          router.refresh();
        }
      }}
    >
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" required className="mt-1 size-4 shrink-0" />
        <span>
          Accetto i <a href="/termini" target="_blank" className="text-cta underline">Termini di servizio</a> e l&apos;
          <a href="/dpa" target="_blank" className="text-cta underline">Accordo sul trattamento dei dati</a> e ho letto l&apos;
          <a href="/privacy" target="_blank" className="text-cta underline">Informativa privacy</a>.
        </span>
      </label>
      <button type="submit" disabled={busy} className="btn btn-primary w-full">
        {busy ? "Attendi…" : "Accetto e continuo"}
      </button>
    </form>
  );
}
