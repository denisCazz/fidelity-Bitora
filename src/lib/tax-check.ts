import "server-only";
import { CF_NAME_ERROR, TAX_ID_ERROR, cfMatchesName, parseTaxId } from "@/lib/tax-id";

/** VIES_URL serve solo ai test (server finto). */
const VIES = process.env.VIES_URL || "https://ec.europa.eu/taxation_customs/vies/rest-api/check-vat-number";

/**
 * Esito salvato con i dati legali: confermata da VIES, codice fiscale valido e coerente col nome,
 * oppure `pending` se VIES non rispondeva (si riprova al salvataggio dei dati legali).
 */
export type TaxCheck = "vies" | "cf" | "pending";
export type TaxCheckResult =
  | { ok: true; value: string; check: TaxCheck; name: string; address: string }
  | { ok: false; error: string };

const clean = (value: unknown, max: number) => {
  const text = typeof value === "string" ? value.replace(/\s*\n\s*/g, ", ").replace(/\s+/g, " ").replace(/^[,\s]+|[,\s]+$/g, "") : "";
  return /^-*$/.test(text) ? "" : text.slice(0, max);
};

/**
 * Partita IVA: deve risultare su VIES. Codice fiscale di persona: deve essere valido
 * e corrispondere a uno dei `names` (chi si registra, o la ragione sociale).
 */
export async function checkTaxId(input: string, names: string[]): Promise<TaxCheckResult> {
  const id = parseTaxId(input);
  if (!id) return { ok: false, error: TAX_ID_ERROR };
  const pending = { ok: true, value: id.value, check: "pending", name: "", address: "" } as const;
  if (id.kind === "cf" && !names.some((name) => cfMatchesName(id.value, name))) return { ok: false, error: CF_NAME_ERROR };
  if (id.kind === "cf") return { ...pending, check: "cf" };
  try {
    const res = await fetch(VIES, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ countryCode: "IT", vatNumber: id.value }),
      signal: AbortSignal.timeout(8_000),
      cache: "no-store",
    });
    const data = (await res.json()) as { valid?: unknown; name?: unknown; address?: unknown };
    if (res.ok && data.valid === true) {
      return { ok: true, value: id.value, check: "vies", name: clean(data.name, 160), address: clean(data.address, 200) };
    }
    if (res.ok && data.valid === false) {
      return {
        ok: false,
        error:
          "Questa partita IVA non risulta su VIES. Può capitare anche se è attiva, perché non tutte le attività sono iscritte: inserisci il codice fiscale del titolare, con il suo nome e cognome.",
      };
    }
    console.warn(`[vies] risposta non utilizzabile (HTTP ${res.status})`);
  } catch (error) {
    console.warn("[vies] non raggiungibile", error instanceof Error ? error.name : "");
  }
  return pending;
}
