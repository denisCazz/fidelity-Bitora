"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { MapPin, Search, Trash2 } from "lucide-react";
import type { GeocodeResult } from "@/lib/geocode";

const LocationMap = dynamic(() => import("@/components/location-map"), {
  ssr: false,
  loading: () => <div className="h-72 w-full animate-pulse rounded-xl bg-slate-100" />,
});

type Props = {
  address: string;
  latitude: number | null;
  longitude: number | null;
  onChange: (latitude: number | null, longitude: number | null) => void;
};

const HINTS: Record<GeocodeResult["precision"], string> = {
  exact: "Controlla sulla mappa che il segnaposto sia sul negozio, poi salva.",
  street: "Ho trovato la via ma non il numero civico: sposta il segnaposto sul negozio, poi salva.",
  area: "Ho trovato solo la zona: sposta il segnaposto sul negozio, poi salva.",
};

function parseCoord(value: string, max: number) {
  const n = Number(value.trim().replace(",", "."));
  return value.trim() && Number.isFinite(n) && Math.abs(n) <= max ? n : null;
}

/** Posizione del negozio: ricerca dall'indirizzo, correzione sulla mappa o coordinate a mano. */
export function LocationPicker({ address, latitude, longitude, onChange }: Props) {
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [chosen, setChosen] = useState<GeocodeResult | null>(null);
  // La mappa scarica le immagini da OpenStreetMap: si apre solo quando serve.
  const [showMap, setShowMap] = useState(false);
  // Indirizzo a cui si riferisce la posizione attuale: se cambia, va ricontrollata.
  const [placedFor, setPlacedFor] = useState(address);
  const [manual, setManual] = useState({ latitude: "", longitude: "" });

  const placed = latitude != null && longitude != null;
  const stale = placed && address.trim() !== placedFor.trim();

  function place(lat: number, lng: number) {
    setPlacedFor(address);
    onChange(lat, lng);
  }

  function choose(result: GeocodeResult) {
    setChosen(result);
    setResults([]);
    setShowMap(true);
    place(result.latitude, result.longitude);
  }

  async function search() {
    setSearching(true);
    setError("");
    setResults([]);
    setChosen(null);
    try {
      const res = await fetch("/api/dashboard/geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; results?: GeocodeResult[] };
      if (!res.ok || !data.results) setError(data.error ?? "Ricerca non riuscita");
      else if (data.results.length === 0) setError("Indirizzo non trovato: controlla via e comune, o inserisci le coordinate a mano.");
      else if (data.results.length === 1) choose(data.results[0]);
      else setResults(data.results);
    } catch {
      setError("Ricerca non riuscita: controlla la connessione");
    }
    setSearching(false);
  }

  function applyManual() {
    const lat = parseCoord(manual.latitude, 90);
    const lng = parseCoord(manual.longitude, 180);
    if (lat == null || lng == null) {
      setError("Coordinate non valide: usa gradi decimali, ad esempio 44.8456 e 7.7193.");
      return;
    }
    setError("");
    setChosen(null);
    setResults([]);
    setShowMap(true);
    place(lat, lng);
  }

  function remove() {
    setChosen(null);
    setResults([]);
    setError("");
    setShowMap(false);
    onChange(null, null);
  }

  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm font-medium">Posizione del negozio (facoltativa)</p>
        <p className="text-xs text-muted">
          Con la posizione la tessera può comparire sul blocco schermo quando il cliente è nei paraggi. La distanza la decidono
          Apple e Google.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={search} disabled={searching || address.trim().length < 5} className="btn btn-dark text-sm">
          <Search className="size-4" />
          {searching ? "Cerco…" : "Trova dall'indirizzo"}
        </button>
        {placed && !showMap ? (
          <button type="button" onClick={() => setShowMap(true)} className="btn btn-ghost text-sm">
            <MapPin className="size-4" />
            Vedi sulla mappa
          </button>
        ) : null}
        {placed ? (
          <button type="button" onClick={remove} className="btn btn-ghost text-sm">
            <Trash2 className="size-4" />
            Togli posizione
          </button>
        ) : null}
      </div>
      <div aria-live="polite" className="space-y-2 text-sm empty:hidden">
        {error ? <p className="text-red-700">{error}</p> : null}
        {stale && results.length === 0 ? (
          <p className="text-amber-700">L&apos;indirizzo è cambiato: cerca di nuovo la posizione o sposta il segnaposto.</p>
        ) : null}
        {results.length > 0 ? (
          <div className="space-y-2">
            <p>Ho trovato più posizioni, scegli quella giusta:</p>
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
              {results.map((result) => (
                <li key={result.label}>
                  <button type="button" onClick={() => choose(result)} className="w-full px-4 py-3 text-left hover:bg-slate-50">
                    {result.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {chosen && !stale ? (
          <p>
            <span className="font-medium">{chosen.label}</span>
            <br />
            <span className={chosen.precision === "exact" ? "text-muted" : "text-amber-700"}>{HINTS[chosen.precision]}</span>
          </p>
        ) : null}
      </div>
      {placed && showMap ? (
        <>
          <LocationMap latitude={latitude} longitude={longitude} onMove={place} />
          <p className="text-xs text-muted">Trascina il segnaposto o tocca la mappa per correggere la posizione.</p>
        </>
      ) : null}
      <details
        className="text-sm"
        onToggle={(event) => {
          if (event.currentTarget.open) setManual({ latitude: String(latitude ?? ""), longitude: String(longitude ?? "") });
        }}
      >
        <summary className="cursor-pointer text-muted">Inserisci le coordinate a mano</summary>
        <div className="mt-3 grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <label className="block">
            <span className="mb-1 block font-medium">Latitudine</span>
            <input className="input" inputMode="decimal" value={manual.latitude} onChange={(e) => setManual({ ...manual, latitude: e.target.value })} />
          </label>
          <label className="block">
            <span className="mb-1 block font-medium">Longitudine</span>
            <input className="input" inputMode="decimal" value={manual.longitude} onChange={(e) => setManual({ ...manual, longitude: e.target.value })} />
          </label>
          <button type="button" onClick={applyManual} className="btn btn-ghost">
            Usa
          </button>
        </div>
      </details>
    </div>
  );
}
