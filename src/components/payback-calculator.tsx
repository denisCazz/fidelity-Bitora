"use client";

import { useState } from "react";

const PRESETS = [
  { label: "Bar (colazione)", spend: 3 },
  { label: "Pizzeria", spend: 20 },
  { label: "Parrucchiere", spend: 30 },
  { label: "Estetista", spend: 40 },
  { label: "Negozio", spend: 25 },
];

/**
 * Quante visite in più al mese servono per coprire l'abbonamento, in base alla
 * spesa media di un cliente. Conto sull'incasso: lo diciamo chiaramente.
 */
export function PaybackCalculator({ priceCents, priceLabel }: { priceCents: number; priceLabel: string }) {
  const [spend, setSpend] = useState(PRESETS[0].spend);
  const valid = Number.isFinite(spend) && spend > 0;
  const visits = valid ? Math.ceil(priceCents / 100 / spend) : 0;
  const perWeek = visits / 4.3;

  return (
    <div className="panel space-y-4">
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => setSpend(preset.spend)}
            className={`rounded-full border px-3 py-1.5 text-sm ${spend === preset.spend ? "border-cta bg-cta-soft text-cta" : "border-line bg-white"}`}
          >
            {preset.label}
          </button>
        ))}
      </div>
      <label className="block max-w-xs">
        <span className="mb-1 block text-sm font-medium">Spesa media di un cliente (€)</span>
        <input
          type="number"
          min={0.5}
          step={0.5}
          value={Number.isFinite(spend) ? spend : ""}
          onChange={(event) => setSpend(Number(event.target.value))}
          className="input"
        />
      </label>
      {valid ? (
        <p className="text-lg">
          Per coprire {priceLabel} al mese {visits === 1 ? "basta" : "servono"}{" "}
          <strong>
            {visits === 1 ? "una visita" : `${visits} visite`} in più al mese
          </strong>
          {visits > 4 ? ` (circa ${perWeek < 1.5 ? "una" : Math.round(perWeek)} a settimana)` : ""}.
        </p>
      ) : null}
      <p className="text-xs text-muted">
        Conto sull&apos;incasso, non sul guadagno, e senza il costo del premio: è un ordine di grandezza per capire se fa per
        te, non una promessa. Le spese medie dei pulsanti sono esempi: inserisci la tua.
      </p>
    </div>
  );
}
