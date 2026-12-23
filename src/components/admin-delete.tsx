"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Trash2 } from "lucide-react";

/** Pulsante «Elimina» con conferma: dice cosa sparisce prima di cancellare. */
export function AdminDelete({ endpoint, name, details }: { endpoint: string; name: string; details: string[] }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(endpoint, { method: "DELETE" });
      if (!res.ok) {
        setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Cancellazione non riuscita. Riprova.");
        return;
      }
      dialog.current?.close();
      router.refresh();
    } catch {
      setError("Connessione non riuscita. Riprova.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        aria-label={`Elimina ${name}`}
        onClick={() => {
          setError("");
          dialog.current?.showModal();
        }}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-red-200 px-4 text-sm font-medium text-red-700 hover:bg-red-50 lg:min-h-9 lg:px-3"
      >
        <Trash2 className="size-4" /> Elimina
      </button>
      <dialog
        ref={dialog}
        aria-label={`Eliminare ${name}?`}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-white p-6 text-left text-base whitespace-normal text-slate-900 backdrop:bg-slate-900/50"
      >
        <h2 className="text-xl font-bold tracking-tight break-words">Eliminare {name}?</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-700">
          {details.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="mt-3 text-sm font-medium text-red-700">Non si può annullare.</p>
        {error ? <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button type="button" autoFocus disabled={busy} onClick={() => dialog.current?.close()} className="btn btn-ghost min-h-12">
            Annulla
          </button>
          <button type="button" disabled={busy} onClick={remove} className="btn min-h-12 bg-red-700 text-white">
            {busy ? "Elimino…" : "Elimina"}
          </button>
        </div>
      </dialog>
    </>
  );
}
