"use client";

import { BellOff, BellRing, Check, Gift, Minus, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCardActions } from "@/components/cards-manager";

/** Schermata che lo staff apre inquadrando il QR della tessera: timbro in un tocco. */
export function StampPanel({
  cardId,
  initialStamps,
  goal,
  initialDevices,
  initialGoogle,
}: {
  cardId: string;
  initialStamps: number;
  goal: number;
  initialDevices: number;
  initialGoogle: boolean;
}) {
  const router = useRouter();
  const [stamps, setStamps] = useState(initialStamps);
  const [devices, setDevices] = useState(initialDevices);
  const [pushed, setPushed] = useState<number | null>(null);
  const [google, setGoogle] = useState(initialGoogle);
  const [done, setDone] = useState("");
  const { busy, error, act } = useCardActions(goal);

  async function run(action: "stamp" | "unstamp" | "redeem") {
    const card = await act(cardId, action);
    if (!card) return;
    setStamps(card.stamps);
    // Aggiorna anche lo storico «Ultimi movimenti», che arriva dal server.
    router.refresh();
    setDevices(card.devices);
    setPushed(card.pushed);
    setGoogle(card.google);
    setDone(action === "stamp" ? "Timbro aggiunto" : action === "redeem" ? "Premio consegnato" : "Timbro tolto");
  }

  const ready = stamps >= goal;
  return (
    <div className="panel space-y-5 text-center">
      <p className="text-6xl font-medium tabular-nums">
        {stamps}
        <span className="text-3xl text-muted">/{goal}</span>
      </p>
      {ready ? <p className="font-medium text-emerald-700">Premio pronto da consegnare 🎁</p> : null}
      <button type="button" disabled={busy} onClick={() => run("stamp")} className="btn btn-primary h-16 w-full text-lg">
        <Plus className="size-6" />
        Aggiungi timbro
      </button>
      {ready ? (
        <button type="button" disabled={busy} onClick={() => run("redeem")} className="btn btn-dark h-14 w-full">
          <Gift className="size-5" />
          Premio consegnato (−{goal} timbri)
        </button>
      ) : null}
      <button type="button" disabled={busy || stamps === 0} onClick={() => run("unstamp")} className="inline-flex items-center gap-1 text-sm text-muted disabled:opacity-40">
        <Minus className="size-4" />
        Togli un timbro
      </button>
      {done ? (
        <p className="flex items-center justify-center gap-2 text-sm text-emerald-700">
          <Check className="size-4" />
          {done}
        </p>
      ) : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <p className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs ${devices > 0 || google ? "bg-sky-50 text-sky-800" : "bg-slate-100 text-slate-600"}`}>
        {devices > 0 || google ? <BellRing className="size-4 shrink-0" /> : <BellOff className="size-4 shrink-0" />}
        {walletStatus(devices, google, pushed)}
      </p>
    </div>
  );
}

function walletStatus(devices: number, google: boolean, pushed: number | null) {
  if (devices === 0 && !google) return "La tessera non è nel Wallet del cliente: niente notifica sul telefono.";
  const parts: string[] = [];
  if (devices > 0) {
    if (pushed === null) parts.push("iPhone: notifica a ogni timbro");
    else parts.push(pushed > 0 ? "iPhone: notifica inviata" : "iPhone: notifica non partita, riprova tra poco");
  }
  if (google) parts.push(pushed === null ? "Android: tessera su Google Wallet" : "Android: tessera aggiornata su Google Wallet");
  return parts.join(" · ");
}
