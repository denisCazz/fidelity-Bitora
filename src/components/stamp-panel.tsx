"use client";

import { Check, Gift, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { useCardActions } from "@/components/cards-manager";

/** Schermata che lo staff apre inquadrando il QR della tessera: timbro in un tocco. */
export function StampPanel({ cardId, initialStamps, goal }: { cardId: string; initialStamps: number; goal: number }) {
  const [stamps, setStamps] = useState(initialStamps);
  const [done, setDone] = useState("");
  const { busy, error, act } = useCardActions(goal);

  async function run(action: "stamp" | "unstamp" | "redeem") {
    const card = await act(cardId, action);
    if (!card) return;
    setStamps(card.stamps);
    setDone(action === "stamp" ? "Timbro aggiunto ✓" : action === "redeem" ? "Premio consegnato ✓" : "Timbro tolto");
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
    </div>
  );
}
