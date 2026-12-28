"use client";

import Link from "next/link";
import { Gift, Minus, Plus, Search, Send, Smartphone, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createOpIds } from "@/lib/op-id";

export type CardRow = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  stamps: number;
  rewardsRedeemed: number;
  devices: number;
  google: boolean;
};

export function useCardActions(goal: number) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [opIds] = useState(createOpIds);
  async function act(id: string, action: "stamp" | "unstamp" | "redeem") {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/dashboard/cards/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, opId: opIds.get(`${id}:${action}`) }),
    }).catch(() => null);
    if (!res) {
      setBusy(false);
      setError("Connessione assente. Riprova.");
      return null;
    }
    const data = (await res.json().catch(() => ({}))) as {
      card?: { stamps: number; rewardsRedeemed: number };
      devices?: number;
      google?: boolean;
      error?: string;
    };
    setBusy(false);
    // Con un errore del server non si sa se il timbro è passato: chi riprova usa lo stesso codice.
    if (res.status < 500) opIds.clear();
    if (!res.ok || !data.card) {
      setError(data.error ?? "Operazione non riuscita");
      return null;
    }
    return { ...data.card, devices: data.devices ?? 0, google: data.google ?? false };
  }
  return { busy, error, act, goal };
}

export function CardsManager({
  cards,
  total: initialTotal,
  goal,
  news,
  newsAt,
  isOwner,
}: {
  /** Prima pagina: il resto si carica cercando o con «Mostra altri». */
  cards: CardRow[];
  total: number;
  goal: number;
  news: string;
  newsAt: string | null;
  isOwner: boolean;
}) {
  const [rows, setRows] = useState(cards);
  const [total, setTotal] = useState(initialTotal);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState("");
  const latest = useRef(0);
  const { busy, error, act } = useCardActions(goal);

  const [removeError, setRemoveError] = useState("");

  async function load(text: string, offset: number) {
    const request = ++latest.current;
    setLoading(true);
    const res = await fetch(`/api/dashboard/cards?q=${encodeURIComponent(text.trim())}&offset=${offset}`).catch(() => null);
    const data = res?.ok ? ((await res.json().catch(() => null)) as { total: number; cards: CardRow[] } | null) : null;
    // Una ricerca più nuova è già partita.
    if (request !== latest.current) return;
    setLoading(false);
    setListError(data ? "" : "Elenco non caricato. Riprova.");
    if (!data) return;
    setTotal(data.total);
    setRows((current) => {
      if (offset === 0) return data.cards;
      // Un timbro nel frattempo cambia l'ordine: niente doppioni.
      const known = new Set(current.map((row) => row.id));
      return [...current, ...data.cards.filter((row) => !known.has(row.id))];
    });
  }

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  function search(text: string) {
    setQuery(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => load(text, 0), 250);
  }

  async function run(id: string, action: "stamp" | "unstamp" | "redeem") {
    const card = await act(id, action);
    if (card) setRows((current) => current.map((row) => (row.id === id ? { ...row, ...card } : row)));
  }

  async function remove(row: CardRow) {
    if (!confirm(`Eliminare la tessera di ${row.firstName} ${row.lastName}? I timbri andranno persi.`)) return;
    setRemoveError("");
    const res = await fetch(`/api/dashboard/cards/${row.id}`, { method: "DELETE" }).catch(() => null);
    if (res?.ok) {
      setRows((current) => current.filter((item) => item.id !== row.id));
      setTotal((n) => n - 1);
    } else setRemoveError(`La tessera di ${row.firstName} ${row.lastName} non è stata eliminata. Riprova.`);
  }

  return (
    <div className="space-y-8">
      {isOwner ? <BroadcastForm news={news} newsAt={newsAt} /> : null}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">{query.trim() ? "Trovati" : "Clienti"} ({total})</h2>
          <label className="relative w-full sm:w-72">
            <Search className="absolute top-3 left-3 size-4 text-muted" />
            <input value={query} onChange={(e) => search(e.target.value)} placeholder="Cerca nome, email, telefono" className="input pl-9" />
          </label>
        </div>
        {error || removeError || listError ? <p role="alert" className="mb-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error || removeError || listError}</p> : null}
        {rows.length === 0 ? (
          <p className="text-muted">Nessuna tessera{query ? " trovata" : " per ora: appendi il QR in negozio!"}.</p>
        ) : (
          <ul className="space-y-3">
            {rows.map((row) => (
              <li key={row.id} className="panel">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Link href={`/dashboard/clienti/${row.id}`} className="text-lg font-medium hover:underline">
                      {row.firstName} {row.lastName}
                    </Link>
                    <p className="text-sm text-muted">
                      {row.email}
                      {row.phone ? ` · ${row.phone}` : ""}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                      <Smartphone className="size-3.5" />
                      {row.devices > 0 && row.google ? "Su Apple e Google Wallet" : row.devices > 0 ? "Su Apple Wallet" : row.google ? "Su Google Wallet" : "Non ancora nel Wallet"}
                      {row.rewardsRedeemed > 0 ? ` · ${row.rewardsRedeemed} premi ricevuti` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" aria-label="Togli un timbro" disabled={busy || row.stamps === 0} onClick={() => run(row.id, "unstamp")} className="grid size-11 place-items-center rounded-full border border-line transition active:scale-90 disabled:opacity-40">
                      <Minus className="size-4" />
                    </button>
                    <span key={row.stamps} className="done-in min-w-14 text-center text-2xl font-medium tabular-nums">
                      {row.stamps}/{goal}
                    </span>
                    <button type="button" aria-label="Aggiungi un timbro" disabled={busy} onClick={() => run(row.id, "stamp")} className="grid size-11 place-items-center rounded-full bg-cta text-white transition active:scale-90 disabled:opacity-40">
                      <Plus className="size-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {row.stamps >= goal ? (
                    <button type="button" disabled={busy} onClick={() => run(row.id, "redeem")} className="btn btn-dark text-sm">
                      <Gift className="size-4" />
                      Premio consegnato
                    </button>
                  ) : null}
                  {isOwner ? (
                  <button type="button" onClick={() => remove(row)} className="inline-flex items-center gap-1 px-3 py-2 text-sm text-muted hover:text-red-600">
                    <Trash2 className="size-4" />
                    Elimina
                  </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
        {rows.length > 0 && rows.length < total ? (
          <button type="button" disabled={loading} onClick={() => load(query, rows.length)} className="btn btn-ghost mt-4 w-full">
            {loading ? "Carico…" : `Mostra altri (${total - rows.length})`}
          </button>
        ) : null}
      </section>
    </div>
  );
}

function BroadcastForm({ news, newsAt }: { news: string; newsAt: string | null }) {
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState("");
  const [current, setCurrent] = useState(news);
  const [lastSent, setLastSent] = useState(newsAt);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    const hoursSince = lastSent ? (Date.now() - new Date(lastSent).getTime()) / 3_600_000 : Infinity;
    if (hoursSince < 72 && !confirm("Hai mandato un messaggio da poco. Troppe notifiche fanno togliere la tessera: inviare comunque?")) return;
    setSending(true);
    setStatus("");
    const res = await fetch("/api/dashboard/message", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    }).catch(() => null);
    if (!res) {
      setSending(false);
      setStatus("Connessione assente: messaggio non inviato.");
      return;
    }
    const data = (await res.json().catch(() => ({}))) as { recipients?: number; error?: string };
    setSending(false);
    if (!res.ok) {
      setStatus(data.error ?? "Invio non riuscito");
      return;
    }
    setCurrent(message);
    setMessage("");
    setLastSent(new Date().toISOString());
    const n = data.recipients ?? 0;
    setStatus(
      n === 0
        ? "Salvato, ma nessun cliente ha ancora accettato di ricevere le novità."
        : `Messaggio in partenza: ${n === 1 ? "lo riceve 1 cliente che ha" : `lo ricevono ${n} clienti che hanno`} accettato le novità, se la tessera è nel Wallet. Con molti clienti servono alcuni minuti.`,
    );
  }

  return (
    <section className="panel">
      <h2 className="text-xl font-semibold">Notifica a tutti i clienti</h2>
      <p className="mt-1 text-sm text-muted">
        Arriva come notifica e resta sul retro della tessera, solo ai clienti che hanno accettato di ricevere novità e
        promozioni (lo prevede la legge sulla privacy). Usala con parsimonia.
      </p>
      {current ? (
        <p className="mt-3 rounded-xl bg-cta-soft px-3 py-2 text-sm">
          Ultimo messaggio{lastSent ? ` (${new Date(lastSent).toLocaleString("it-IT", { dateStyle: "medium", timeStyle: "short" })})` : ""}: {current}
        </p>
      ) : null}
      <form onSubmit={send} className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input value={message} onChange={(e) => setMessage(e.target.value)} maxLength={200} placeholder="Es. Questo weekend timbro doppio! ✨" className="input" />
        <button type="submit" disabled={sending || message.trim().length < 3} className="btn btn-primary shrink-0">
          <Send className="size-4" />
          {sending ? "Invio…" : "Invia"}
        </button>
      </form>
      {status ? <p className="mt-2 text-sm text-muted">{status}</p> : null}
    </section>
  );
}
