"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronDown, CircleCheck, ShieldCheck } from "lucide-react";
import type { BusinessLegal } from "@/lib/legal";

/** Dati del negozio come titolare del trattamento: compaiono nell'informativa ai clienti. */
export function LegalForm({ initial, slug, complete }: { initial: BusinessLegal | null; slug: string; complete: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(!complete);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setStatus(null);
    const res = await fetch("/api/dashboard/legal", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget).entries())),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setBusy(false);
    setStatus(res.ok ? { ok: true, text: "Dati legali salvati." } : { ok: false, text: data.error ?? "Salvataggio non riuscito" });
    if (res.ok) router.refresh();
  }

  return (
    <section id="dati-legali" className={`panel scroll-mt-20 ${complete ? "" : "border-amber-300! bg-amber-50/50!"}`}>
      {/* Compilati: una riga sola, si riapre al tocco. */}
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 text-left">
        {complete ? <CircleCheck className="size-6 shrink-0 text-emerald-600" /> : <ShieldCheck className="size-6 shrink-0 text-amber-600" />}
        <span className="min-w-0 flex-1">
          <span role="heading" aria-level={2} className="block text-lg font-semibold">Dati legali</span>
          <span className="block text-sm text-muted">{complete ? "Completi. Tocca per vederli o cambiarli." : "Obbligatori per pubblicare la tessera."}</span>
        </span>
        <ChevronDown className={`size-5 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <div hidden={!open} className="mt-4 space-y-4">
        <p className="text-sm text-muted">
          Per la legge sulla privacy sei tu il titolare dei dati dei tuoi clienti: questi dati compaiono nella{" "}
          <a href={`/c/${slug}/privacy`} target="_blank" rel="noreferrer" className="text-cta underline">
            tua informativa
          </a>
          , che generiamo noi e mostriamo ai clienti quando si iscrivono.
        </p>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Ragione sociale o nome e cognome</span>
            <input name="legalName" required minLength={2} maxLength={160} defaultValue={initial?.legalName ?? ""} className="input" placeholder="Es. Bar Centrale di Mario Rossi" />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Partita IVA o codice fiscale</span>
            <input name="vatNumber" required minLength={5} maxLength={32} defaultValue={initial?.vatNumber ?? ""} className="input" />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Sede (indirizzo completo)</span>
            <input name="address" required minLength={5} maxLength={200} defaultValue={initial?.address ?? ""} className="input" placeholder="Via, numero, CAP, città" />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Email per la privacy</span>
            <input name="email" type="email" required maxLength={160} defaultValue={initial?.email ?? ""} className="input" />
          </label>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <button type="submit" disabled={busy} className="btn btn-dark">
              {busy ? "Salvo…" : "Salva dati legali"}
            </button>
            {status ? <span className={`text-sm ${status.ok ? "text-emerald-700" : "text-red-600"}`}>{status.text}</span> : null}
          </div>
        </form>
      </div>
    </section>
  );
}
