import "server-only";

/**
 * Dall'indirizzo del negozio alle coordinate, con Nominatim (OpenStreetMap).
 * Regole del servizio: al massimo una richiesta al secondo, User-Agent riconoscibile,
 * risultati in cache e niente ricerca mentre si scrive (parte solo dal pulsante).
 * https://operations.osmfoundation.org/policies/nominatim/
 */

/** GEOCODE_URL serve solo ai test (server finto). */
const API = process.env.GEOCODE_URL || "https://nominatim.openstreetmap.org/search";
const USER_AGENT = "FidelityBitora/1.0 (+https://fidelity.bitora.it)";
const MIN_INTERVAL_MS = 1_100;
const CACHE_MAX = 500;

export type GeocodePrecision = "exact" | "street" | "area";
export type GeocodeResult = { latitude: number; longitude: number; label: string; precision: GeocodePrecision };

type NominatimPlace = { lat: string; lon: string; display_name: string; place_rank: number };

const cache = new Map<string, GeocodeResult[]>();
let queue: Promise<unknown> = Promise.resolve();
let lastCall = 0;

/** Mette in fila le chiamate, distanziate di almeno un secondo. */
function throttled<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = lastCall + MIN_INTERVAL_MS - Date.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    lastCall = Date.now();
    return task();
  });
  queue = run.catch(() => {});
  return run;
}

/** «Via Roma, 12 - 10022 Carmagnola (TO)» → «Via Roma 12, 10022 Carmagnola». */
export function cleanAddress(address: string) {
  return address
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+[-–—]\s+/g, ", ")
    .replace(/,\s*(\d+\s*(?:\/?\s*[a-z])?)(?=\s*(?:,|$))/i, " $1")
    .replace(/\s+/g, " ")
    .replace(/\s+,/g, ",")
    .replace(/(?:,\s*)+/g, ", ")
    .replace(/^[,\s]+|[,\s]+$/g, "");
}

/** Ricerche da provare in ordine: indirizzo intero, poi solo CAP e comune. */
export function addressQueries(address: string) {
  const full = cleanAddress(address);
  const parts = full.split(", ").filter((part) => !/^itali?a$/i.test(part));
  const town = parts.length > 1 ? parts[parts.length - 1] : "";
  return [...new Set([full, town])].filter((query) => query.length >= 3);
}

function precisionOf(rank: number): GeocodePrecision {
  if (rank >= 30) return "exact";
  return rank >= 26 ? "street" : "area";
}

async function search(query: string): Promise<GeocodeResult[]> {
  const url = new URL(API);
  url.search = new URLSearchParams({
    q: query,
    format: "jsonv2",
    limit: "5",
    countrycodes: "it",
    "accept-language": "it",
  }).toString();
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Nominatim HTTP ${res.status}`);
  const places = (await res.json()) as NominatimPlace[];
  const seen = new Set<string>();
  const results: GeocodeResult[] = [];
  for (const place of places) {
    const latitude = Number(place.lat);
    const longitude = Number(place.lon);
    // La stessa via può comparire più volte, un tratto alla volta.
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || seen.has(place.display_name)) continue;
    seen.add(place.display_name);
    results.push({ latitude, longitude, label: place.display_name, precision: precisionOf(place.place_rank) });
  }
  return results;
}

/** Possibili posizioni per un indirizzo italiano (vuoto se non trovato). */
export async function geocodeAddress(address: string): Promise<GeocodeResult[]> {
  const queries = addressQueries(address);
  const key = queries.join("|").toLowerCase();
  const cached = cache.get(key);
  if (cached) return cached;
  let results: GeocodeResult[] = [];
  for (const query of queries) {
    results = await throttled(() => search(query));
    if (results.length > 0) break;
  }
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value as string);
  cache.set(key, results);
  return results;
}
