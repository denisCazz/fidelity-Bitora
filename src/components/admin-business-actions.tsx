"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AdminBusinessActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function run(body: Record<string, unknown>, question: string) {
    if (!confirm(question)) return;
    setBusy(true);
    const res = await fetch(`/api/admin/businesses/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setBusy(false);
    if (!res.ok) alert(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Operazione non riuscita");
    router.refresh();
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      <button type="button" disabled={busy} className="rounded-full border border-line px-2.5 py-1 text-xs hover:bg-slate-50" onClick={() => run({ action: "extend_trial", days: 14 }, "Prolungare la prova di 14 giorni?")}>
        +14 giorni prova
      </button>
      {status !== "free" ? (
        <button type="button" disabled={busy} className="rounded-full border border-line px-2.5 py-1 text-xs hover:bg-slate-50" onClick={() => run({ action: "set_free" }, "Rendere gratuito questo negozio?")}>
          Gratuito
        </button>
      ) : (
        <button type="button" disabled={busy} className="rounded-full border border-line px-2.5 py-1 text-xs hover:bg-slate-50" onClick={() => run({ action: "set_trial" }, "Togliere il gratuito e tornare alla prova?")}>
          Togli gratuito
        </button>
      )}
    </div>
  );
}
