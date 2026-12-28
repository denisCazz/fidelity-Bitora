"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CameraOff, Check, Gift, LoaderCircle, Plus, Search, Undo2, X } from "lucide-react";
import { StampGrid } from "@/components/stamp-grid";
import type { CardDesign } from "@/lib/card-design";
import { createOpIds } from "@/lib/op-id";
import { parseScan } from "@/lib/scan";

type ScannedCard = {
  id: string;
  name: string;
  shop: string;
  stamps: number;
  design: CardDesign;
  /** Minuti dall'ultima visita, solo se recente. */
  minutesAgo: number | null;
};
type Action = "stamp" | "unstamp" | "redeem";
type View =
  | { kind: "scan"; hint?: string }
  | { kind: "loading" }
  | { kind: "card"; card: ScannedCard; done: Action | null };

const DONE_TEXT = { stamp: "Timbro aggiunto", unstamp: "Timbro tolto", redeem: "Premio consegnato" } as const;
/** Dopo un'operazione si torna da soli alla fotocamera. */
const NEXT_AFTER_MS = 5000;
/** La stessa tessera, ancora davanti alla fotocamera, non si riapre. */
const SAME_CARD_MS = 2500;

const vibrate = (pattern: number | number[]) => navigator.vibrate?.(pattern);

async function request<T>(url: string, init?: RequestInit): Promise<{ data: T | null; status: number; error: string }> {
  try {
    const res = await fetch(url, init);
    const data = await res.json().catch(() => ({}));
    return res.ok ? { data, status: res.status, error: "" } : { data: null, status: res.status, error: data.error ?? "Operazione non riuscita" };
  } catch {
    return { data: null, status: 0, error: "Connessione assente. Riprova." };
  }
}

/** Cassa a tutto schermo: si inquadra il QR della tessera e si timbra con un tocco. */
export function CashDesk({ shopName }: { shopName: string }) {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const scanning = useRef(true);
  const lastSeen = useRef({ text: "", at: 0 });
  const [view, setView] = useState<View>({ kind: "scan" });
  const [camera, setCamera] = useState<"starting" | "on" | "off">("starting");
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [opIds] = useState(createOpIds);

  const backToScan = useCallback((hint?: string) => {
    scanning.current = true;
    opIds.clear();
    setError("");
    setView({ kind: "scan", hint });
  }, [opIds]);

  const open = useCallback(
    async (text: string) => {
      const now = Date.now();
      const same = lastSeen.current.text === text && now - lastSeen.current.at < SAME_CARD_MS;
      lastSeen.current = { text, at: now };
      if (same || !scanning.current) return;
      const scan = parseScan(text);
      if (scan.kind !== "card") {
        setView({
          kind: "scan",
          hint: scan.kind === "poster" ? "Questo è il QR del negozio: serve quello sulla tessera del cliente." : "Questo QR non è una tessera Fidelity.",
        });
        return;
      }
      scanning.current = false;
      vibrate(40);
      setView({ kind: "loading" });
      const { data, status, error: message } = await request<{ card: ScannedCard }>(`/api/dashboard/cards/${scan.id}`);
      if (data) setView({ kind: "card", card: data.card, done: null });
      else if (status === 401) router.push("/accedi?from=/dashboard/cassa");
      else backToScan(status === 403 ? "Questa tessera è di un altro negozio." : message);
    },
    [backToScan, router],
  );

  useEffect(() => {
    let scanner: { destroy: () => void } | null = null;
    let cancelled = false;
    (async () => {
      try {
        const { default: QrScanner } = await import("qr-scanner");
        if (cancelled || !video.current) return;
        const instance = new QrScanner(video.current, (result) => open(result.data), {
          returnDetailedScanResult: true,
          preferredCamera: "environment",
          maxScansPerSecond: 10,
          onDecodeError: () => {},
        });
        scanner = instance;
        await instance.start();
        if (!cancelled) setCamera("on");
      } catch {
        if (!cancelled) setCamera("off");
      }
    })();
    return () => {
      cancelled = true;
      scanner?.destroy();
    };
  }, [open, attempt]);

  const card = view.kind === "card" ? view.card : null;
  const done = view.kind === "card" ? view.done : null;
  const ready = card ? card.stamps >= card.design.goal : false;

  // Premio appena raggiunto: si aspetta la scelta del cassiere, senza andare avanti da soli.
  const autoNext = done !== null && !(ready && done === "stamp") && !busy && !error;
  useEffect(() => {
    if (!autoNext) return;
    const timer = setTimeout(() => backToScan(), NEXT_AFTER_MS);
    return () => clearTimeout(timer);
  }, [autoNext, done, backToScan]);

  async function act(action: Action) {
    if (!card || busy) return;
    setBusy(true);
    setError("");
    const { data, status, error: message } = await request<{ card: { stamps: number } }>(`/api/dashboard/cards/${card.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, opId: opIds.get(`${card.id}:${action}`) }),
    });
    setBusy(false);
    // Senza risposta non si sa se il timbro è passato: chi riprova usa lo stesso codice.
    if (status > 0 && status < 500) opIds.clear();
    if (!data) {
      vibrate([60, 60, 60]);
      setError(message);
      return;
    }
    vibrate(data.card.stamps >= card.design.goal ? [60, 60, 160] : 90);
    setView({ kind: "card", card: { ...card, stamps: data.card.stamps, minutesAgo: null }, done: action });
  }

  return (
    <div className="fixed inset-0 z-30 flex flex-col overflow-hidden bg-slate-950 text-white">
      <h1 className="sr-only">Cassa</h1>
      <video ref={video} muted playsInline className={`absolute inset-0 size-full object-cover transition-opacity duration-300 ${camera === "on" ? "opacity-100" : "opacity-0"}`} />

      <header className="relative z-20 flex items-center justify-between gap-3 bg-gradient-to-b from-slate-950/80 to-transparent px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-8">
        <p className="min-w-0 truncate text-lg font-semibold">{shopName}</p>
        <Link href="/dashboard" aria-label="Chiudi la cassa" className="rounded-full bg-white/15 p-2.5 backdrop-blur">
          <X className="size-5" />
        </Link>
      </header>

      <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
        {camera === "off" ? (
          <div className="max-w-xs space-y-3">
            <CameraOff className="mx-auto size-10 text-slate-400" />
            <p className="text-lg font-semibold">La fotocamera non si apre</p>
            <p className="text-sm text-slate-300">
              Consenti l&apos;uso della fotocamera a questo sito nelle impostazioni del browser, poi riprova. Intanto puoi cercare il cliente per nome.
            </p>
            <button
              type="button"
              className="btn bg-white text-brand"
              onClick={() => {
                setCamera("starting");
                setAttempt((value) => value + 1);
              }}
            >
              Riprova
            </button>
          </div>
        ) : (
          <>
            <div className="scan-frame aspect-square w-[min(68vw,42dvh)]">
              {camera === "starting" || view.kind === "loading" ? (
                <span className="absolute inset-0 grid place-items-center">
                  <LoaderCircle className="size-10 animate-spin" />
                </span>
              ) : null}
            </div>
            <p role="status" className={`relative max-w-xs rounded-2xl px-4 py-2 font-medium ${view.kind === "scan" && view.hint ? "bg-amber-300 text-amber-950" : "bg-slate-950/60"}`}>
              {view.kind === "scan" && view.hint ? view.hint : "Inquadra il QR sulla tessera del cliente"}
            </p>
          </>
        )}
      </div>

      <footer className="relative z-20 flex justify-center bg-gradient-to-t from-slate-950/80 to-transparent px-4 pt-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <Link href="/dashboard/clienti" className="btn bg-white/15 backdrop-blur">
          <Search className="size-4" />
          Cerca per nome
        </Link>
      </footer>

      {card ? (
        <div className="absolute inset-0 z-30 flex items-end justify-center bg-slate-950/60 sm:items-center" role="dialog" aria-modal="true" aria-label={`Tessera di ${card.name}`}>
          <div className="sheet-in max-h-full w-full max-w-md space-y-4 overflow-y-auto rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-slate-900 sm:rounded-3xl">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-2xl font-bold tracking-tight">{card.name}</p>
                {card.shop !== shopName ? <p className="truncate text-sm font-medium text-amber-700">Tessera di {card.shop}</p> : null}
              </div>
              <p className="shrink-0 text-2xl font-semibold tabular-nums">
                {card.stamps}
                <span className="text-muted">/{card.design.goal}</span>
              </p>
            </div>

            {/* La chiave cambia a ogni operazione: il timbro nuovo si anima. */}
            <div className="card-stamp flex justify-center rounded-2xl px-3 py-5" data-last={done === "stamp" ? Math.min(card.stamps, card.design.goal) : undefined} style={{ background: card.design.backgroundColor }}>
              <StampGrid key={card.stamps} design={card.design} stamps={card.stamps} scale={0.85} />
            </div>

            {done ? (
              <p role="status" className="done-in flex items-center justify-center gap-2 text-lg font-semibold text-emerald-700">
                <Check className="size-6" /> {DONE_TEXT[done]}
              </p>
            ) : null}
            {ready ? (
              <p className="text-center font-medium">
                Premio pronto: <strong>{card.design.reward}</strong> 🎁
              </p>
            ) : null}
            {!done && card.minutesAgo !== null ? (
              <p className="rounded-xl bg-amber-50 px-4 py-2.5 text-center text-sm text-amber-900">
                Ultima visita {card.minutesAgo < 1 ? "meno di un minuto fa" : card.minutesAgo < 60 ? `${card.minutesAgo} min fa` : `${Math.floor(card.minutesAgo / 60)} ore fa`}: ha già il timbro?
              </p>
            ) : null}
            {error ? <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-center text-sm text-red-700">{error}</p> : null}

            <div className="space-y-2">
              {ready && done !== "redeem" ? (
                <button type="button" disabled={busy} onClick={() => act("redeem")} className="btn btn-dark h-16 w-full text-lg">
                  <Gift className="size-6" /> Consegna il premio
                </button>
              ) : null}
              {!done ? (
                <button type="button" disabled={busy} onClick={() => act("stamp")} className={`btn h-16 w-full text-lg ${ready ? "btn-ghost" : "btn-primary"}`}>
                  {busy ? <LoaderCircle className="size-6 animate-spin" /> : <Plus className="size-6" />} Aggiungi timbro
                </button>
              ) : null}
              <div className="flex gap-2">
                {done === "stamp" ? (
                  <button type="button" disabled={busy} onClick={() => act("unstamp")} className="btn btn-ghost flex-1">
                    <Undo2 className="size-4" /> Annulla
                  </button>
                ) : null}
                <button type="button" disabled={busy} onClick={() => backToScan()} className={`btn flex-1 ${done ? "btn-primary" : "btn-ghost"}`}>
                  {done ? "Prossimo cliente" : "Chiudi"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
