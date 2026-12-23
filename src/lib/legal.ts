import { z } from "zod";
import type { TaxCheck } from "@/lib/tax-check";

/**
 * Dati legali della piattaforma e del singolo negozio.
 * Cambiando LEGAL_VERSION i titolari devono riaccettare Termini e DPA al prossimo accesso.
 */
export const LEGAL_VERSION = "2026-12-18.2";
export const LEGAL_UPDATED = "18 dicembre 2026";

export const COMPANY = {
  brand: "Bitora",
  holder: "Denis Cazzulo",
  vat: "13359170019",
  city: "Carmagnola (TO), Italia",
  email: "info@bitora.it",
  privacyEmail: "privacy@bitora.it",
  phone: "+39 351 497 9670",
  site: "https://bitora.it",
};

/** Fornitori che trattano dati per conto di Bitora (sub-responsabili). */
export const SUBPROCESSORS = [
  { name: "Fornitore del server (VPS) gestito con Coolify", purpose: "Hosting dell'applicazione e del database", location: "Unione europea" },
  { name: "Resend, Inc.", purpose: "Invio delle email (codici di accesso, link della tessera, inviti)", location: "USA, con clausole contrattuali standard" },
  { name: "Stripe Payments Europe, Ltd.", purpose: "Pagamento degli abbonamenti dei negozi", location: "Irlanda (UE)" },
  { name: "Apple Inc.", purpose: "Aggiornamenti e notifiche delle tessere in Apple Wallet", location: "USA, con clausole contrattuali standard" },
  { name: "Google LLC / Google Ireland Ltd.", purpose: "Aggiornamenti e notifiche delle tessere in Google Wallet", location: "UE/USA, con clausole contrattuali standard" },
  { name: "Cloudflare, Inc.", purpose: "Protezione anti-bot dei moduli (quando attiva)", location: "USA, con clausole contrattuali standard" },
];

/** Tempi di conservazione (usati anche dalla pulizia automatica). */
export const RETENTION = {
  loginCodesDays: 2,
  invitesDays: 30,
  ipHashDays: 90,
  /** Negozio sospeso o disdetto: dati conservati per poter riattivare, poi cancellati. */
  inactiveBusinessDays: 365,
};

const text = (max: number) => z.string().trim().max(max);

export const businessLegalSchema = z.object({
  legalName: text(160).min(2),
  vatNumber: text(32).min(5),
  address: text(200).min(5),
  email: text(160).pipe(z.email()),
});
export type BusinessLegal = z.infer<typeof businessLegalSchema> & {
  /** Esito della verifica del numero, scritto solo dal server. */
  taxCheck?: TaxCheck;
};

export function isLegalComplete(legal: BusinessLegal | null | undefined): legal is BusinessLegal {
  return businessLegalSchema.safeParse(legal ?? {}).success;
}
