"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Trash2 } from "lucide-react";

function Confirmed({
  title,
  text,
  expected,
  placeholder,
  endpoint,
  button,
  after,
}: {
  title: string;
  text: string;
  expected: string;
  placeholder: string;
  endpoint: string;
  button: string;
  after: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <details className="rounded-xl border border-red-200 p-4">
      <summary className="cursor-pointer text-sm font-medium text-red-700">{title}</summary>
      <p className="mt-2 text-sm text-muted">{text}</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input value={value} onChange={(e) => setValue(e.target.value)} placeholder={placeholder} className="input" />
        <button
          type="button"
          disabled={busy || value.trim() !== expected.trim()}
          className="btn shrink-0 bg-red-600 text-white"
          onClick={async () => {
            setBusy(true);
            setError("");
            const res = await fetch(endpoint, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ confirm: value }),
            });
            setBusy(false);
            if (!res.ok) {
              setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Operazione non riuscita");
              return;
            }
            router.push(after);
            router.refresh();
          }}
        >
          <Trash2 className="size-4" />
          {busy ? "Attendi…" : button}
        </button>
      </div>
      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
    </details>
  );
}

export function DangerZone({ businessName, isOwner }: { businessName: string; isOwner: boolean }) {
  return (
    <div className="space-y-3">
      {isOwner ? (
        <Confirmed
          title={`Cancella il negozio «${businessName}»`}
          text="Elimina subito il negozio, la tessera e i dati di tutti i suoi clienti (tessere, timbri, premi). L'abbonamento viene chiuso senza altri addebiti. Esporta prima i clienti se ti servono. Non si può annullare."
          expected={businessName}
          placeholder="Scrivi il nome del negozio"
          endpoint="/api/dashboard/delete"
          button="Cancella negozio"
          after="/dashboard"
        />
      ) : null}
      <Confirmed
        title="Cancella il mio account"
        text="Elimina il tuo accesso al pannello. Se sei l'unico titolare di un negozio, prima cancella il negozio o nomina un altro titolare."
        expected="ELIMINA"
        placeholder="Scrivi ELIMINA"
        endpoint="/api/auth/delete-account"
        button="Cancella account"
        after="/"
      />
    </div>
  );
}
