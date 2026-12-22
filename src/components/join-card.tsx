"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { postJson, type JoinTarget } from "@/components/account-login";

/** Cliente già collegato: aggiunge la tessera del negozio con un tocco (più gli eventuali dati mancanti). */
export function JoinCard({
  join,
  firstName,
  ask,
  accent,
}: {
  join: JoinTarget;
  firstName: string;
  ask: { phone: boolean; birthday: boolean };
  accent: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    const result = await postJson(`/api/c/${join.slug}/join`, {
      phone: form.get("phone") ?? "",
      birthday: form.get("birthday") ?? "",
      privacy: form.get("privacy") === "on",
      marketing: form.get("marketing") === "on",
    });
    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    router.push(`/c/${join.slug}/tessera?nuova=1`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="panel space-y-4 text-left">
      <div>
        <h2 className="text-xl font-semibold">Ciao {firstName}!</h2>
        <p className="text-sm text-muted">Aggiungi la tessera di {join.businessName} al tuo account: i tuoi dati ci sono già.</p>
      </div>
      {ask.phone ? (
        <input name="phone" type="tel" required={join.fields.phone === "required"} maxLength={32} autoComplete="tel" placeholder={`Telefono${join.fields.phone === "optional" ? " (facoltativo)" : ""}`} className="input" />
      ) : null}
      {ask.birthday ? (
        <label className="block">
          <span className="mb-1 block text-sm text-muted">Data di nascita{join.fields.birthday === "optional" ? " (facoltativa)" : ""}</span>
          <input name="birthday" type="date" required={join.fields.birthday === "required"} className="input" />
        </label>
      ) : null}
      <label className="flex items-start gap-3 text-sm text-muted">
        <input type="checkbox" name="privacy" required className="mt-1 size-4 shrink-0" />
        <span>
          Ho letto l&apos;
          <a href={`/c/${join.slug}/privacy`} target="_blank" className="text-cta underline">
            informativa privacy di {join.businessName}
          </a>{" "}
          e accetto il regolamento della tessera.
        </span>
      </label>
      <label className="flex items-start gap-3 text-sm text-muted">
        <input type="checkbox" name="marketing" className="mt-1 size-4 shrink-0" />
        <span>
          <strong className="font-medium text-slate-700">Facoltativo:</strong> voglio ricevere novità e promozioni di{" "}
          {join.businessName} sul telefono. Puoi cambiare idea quando vuoi.
        </span>
      </label>
      <button type="submit" disabled={busy} className="btn w-full text-white" style={{ background: accent }}>
        {busy ? "Aggiungo…" : "Aggiungi la tessera"}
      </button>
      {error ? <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
    </form>
  );
}
