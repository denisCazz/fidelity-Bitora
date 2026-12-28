import { SignJWT, importPKCS8 } from "jose";
import { and, desc, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import type { BusinessInfo } from "@/lib/business";
import { BY_BITORA, atStamp, rulesText, stampsValue } from "@/lib/card-design";
import { appUrl } from "@/lib/config";
import { getDb } from "@/lib/db";
import { loyaltyCards, type CardWithCustomer } from "@/lib/db/schema";
import { cardNumber, staffCardUrl } from "@/lib/wallet/pass";

/**
 * Google Wallet (Android) tramite la REST API "walletobjects".
 *
 * - Una LoyaltyClass per negozio (nome, logo, colore, regole, "by Bitora").
 * - Un LoyaltyObject per tessera (cliente, timbri, QR, immagine con i timbri).
 * - Il pulsante "Aggiungi a Google Wallet" crea/aggiorna l'oggetto e porta a un
 *   link firmato (JWT "savetowallet") che lo referenzia per id.
 * - Timbri: PATCH dell'oggetto con notifyPreference NOTIFY_ON_UPDATE (notifica Android).
 * - Messaggi a tutti: un messaggio TEXT_AND_NOTIFY sulla classe del negozio.
 *
 * Configurazione: GOOGLE_WALLET_ISSUER_ID e GOOGLE_WALLET_SERVICE_ACCOUNT
 * (JSON della chiave del service account, anche in base64).
 */

/** GOOGLE_WALLET_API_URL serve solo ai test (server finto). */
const API = process.env.GOOGLE_WALLET_API_URL || "https://walletobjects.googleapis.com/walletobjects/v1";
const SCOPE = "https://www.googleapis.com/auth/wallet_object.issuer";

type ServiceAccount = { client_email: string; private_key: string; token_uri?: string };

function readServiceAccount(): ServiceAccount | null {
  const raw = process.env.GOOGLE_WALLET_SERVICE_ACCOUNT?.trim();
  if (!raw) return null;
  try {
    const json = raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
    const parsed = JSON.parse(json) as ServiceAccount;
    return parsed.client_email && parsed.private_key ? parsed : null;
  } catch {
    console.error("[google-wallet] GOOGLE_WALLET_SERVICE_ACCOUNT non è un JSON valido");
    return null;
  }
}

export function getGoogleWalletConfig() {
  const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID?.trim() ?? "";
  const account = readServiceAccount();
  return {
    issuerId,
    account,
    configured: Boolean(issuerId && account),
    // Pulsante visibile ai clienti solo con GOOGLE_WALLET_PUBLIC=true (dopo l'approvazione di Google).
    public: process.env.GOOGLE_WALLET_PUBLIC === "true",
  };
}

// --- Autenticazione ----------------------------------------------------------

let cachedToken: { value: string; expiresAt: number } | null = null;

async function privateKey(account: ServiceAccount) {
  return importPKCS8(account.private_key.replace(/\\n/g, "\n"), "RS256");
}

async function accessToken(account: ServiceAccount) {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value;
  const tokenUri = account.token_uri || "https://oauth2.googleapis.com/token";
  const assertion = await new SignJWT({ scope: SCOPE })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(account.client_email)
    .setAudience(tokenUri)
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(await privateKey(account));
  const res = await fetch(tokenUri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error?: string };
  if (!res.ok || !data.access_token) throw new Error(`token Google non ottenuto: ${data.error ?? res.status}`);
  cachedToken = { value: data.access_token, expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000 };
  return cachedToken.value;
}

async function call(method: string, path: string, body?: unknown) {
  const { account } = getGoogleWalletConfig();
  if (!account) throw new Error("Google Wallet non configurato");
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${await accessToken(account)}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  return { status: res.status, ok: res.ok, data };
}

function failed(label: string, result: { status: number; data: unknown }): never {
  throw new Error(`[google-wallet] ${label}: HTTP ${result.status} ${JSON.stringify(result.data)?.slice(0, 400)}`);
}

// --- Identificativi e contenuti -----------------------------------------------

/** Gli id ammettono solo lettere, numeri, '.', '_' e '-'. */
const safe = (value: string) => value.replace(/[^a-zA-Z0-9_-]/g, "_");

export function classId(businessId: string) {
  return `${getGoogleWalletConfig().issuerId}.fb_${safe(businessId)}`;
}

export function objectId(cardId: string) {
  return `${getGoogleWalletConfig().issuerId}.card_${safe(cardId)}`;
}

const image = (uri: string, description: string) => ({
  sourceUri: { uri },
  contentDescription: { defaultValue: { language: "it-IT", value: description } },
});

/** Le immagini devono essere raggiungibili da Google: si servono da questa app (https). */
function version(date: Date) {
  return date.getTime().toString(36);
}

export function buildClass(business: BusinessInfo) {
  const base = appUrl();
  const design = business.design;
  const links = [
    { id: "cards", uri: `${base}/tessere`, description: "Le tue tessere online" },
    ...(design.website ? [{ id: "site", uri: design.website, description: "Sito" }] : []),
    { id: "bitora", uri: "https://bitora.it", description: BY_BITORA },
  ];
  return {
    id: classId(business.id),
    issuerName: business.name.slice(0, 60),
    programName: design.title || business.name,
    programLogo: image(`${base}/api/google-wallet/logo/${business.id}?v=${version(business.updatedAt)}`, business.name),
    hexBackgroundColor: design.backgroundColor,
    reviewStatus: "UNDER_REVIEW",
    countryCode: "IT",
    accountNameLabel: "Cliente",
    accountIdLabel: "Tessera",
    multipleDevicesAndHoldersAllowedStatus: "ONE_USER_ALL_DEVICES",
    textModulesData: [
      { id: "how", header: "Come funziona", body: rulesText(design) },
      ...(design.address ? [{ id: "address", header: "Indirizzo", body: design.address }] : []),
      ...(design.phone ? [{ id: "phone", header: "Telefono", body: design.phone }] : []),
      { id: "bitora", header: "Tessera digitale", body: `${BY_BITORA} · bitora.it` },
    ],
    linksModuleData: { uris: links },
    ...(design.latitude != null && design.longitude != null
      ? { merchantLocations: [{ latitude: design.latitude, longitude: design.longitude }] }
      : {}),
  };
}

export function buildObject(business: BusinessInfo, card: CardWithCustomer) {
  const base = appUrl();
  const design = business.design;
  const custom = design.customFields.map((field) => ({ id: `custom_${safe(field.id)}`, header: field.label, body: field.value }));
  return {
    id: objectId(card.id),
    classId: classId(business.id),
    state: "ACTIVE",
    accountName: `${card.customer.firstName} ${card.customer.lastName}`.trim(),
    accountId: cardNumber(card.id),
    loyaltyPoints: {
      label: design.stampsLabel.slice(0, 9),
      balance: { string: stampsValue(card.stamps, design.goal) },
    },
    barcode: { type: "QR_CODE", value: staffCardUrl(card.id), alternateText: cardNumber(card.id) },
    heroImage: image(
      `${base}/api/google-wallet/hero/${card.id}?v=${version(card.updatedAt)}-${card.stamps}-${version(business.updatedAt)}`,
      `${card.stamps} timbri su ${design.goal}`,
    ),
    textModulesData: [
      { id: "reward", header: "Premio", body: `${atStamp(design.goal)}: ${design.reward}` },
      ...(card.marketingConsentAt && card.nudgeText ? [{ id: "nudge", header: "Per te", body: card.nudgeText }] : []),
      ...(card.marketingConsentAt && business.news ? [{ id: "news", header: "Novità", body: business.news }] : []),
      { id: "rewards", header: "Premi già ricevuti", body: String(card.rewardsRedeemed) },
      ...custom,
    ],
  };
}

// --- Operazioni ----------------------------------------------------------------

/** Crea la classe del negozio o la aggiorna (grafica, regole, contatti). */
export async function upsertClass(business: BusinessInfo) {
  const body = buildClass(business);
  const existing = await call("GET", `/loyaltyClass/${encodeURIComponent(body.id)}`);
  if (existing.status === 404) {
    const created = await call("POST", "/loyaltyClass", body);
    if (!created.ok) failed("creazione classe", created);
    return;
  }
  if (!existing.ok) failed("lettura classe", existing);
  const updated = await call("PATCH", `/loyaltyClass/${encodeURIComponent(body.id)}`, body);
  if (!updated.ok) failed("aggiornamento classe", updated);
}

/** Crea o aggiorna la tessera su Google. Con `notify` Android mostra una notifica. */
export async function upsertObject(business: BusinessInfo, card: CardWithCustomer, notify = false) {
  const body = buildObject(business, card);
  const path = `/loyaltyObject/${encodeURIComponent(body.id)}`;
  // NOTIFY_ON_UPDATE: Android mostra una notifica (solo per i campi ammessi da Google).
  const updated = await call("PATCH", path, notify ? { ...body, notifyPreference: "NOTIFY_ON_UPDATE" } : body);
  if (updated.ok) {
    await recordSaved(card, updated.data);
    return "updated" as const;
  }
  if (updated.status !== 404) failed("aggiornamento tessera", updated);
  const created = await call("POST", "/loyaltyObject", body);
  if (!created.ok) failed("creazione tessera", created);
  return "created" as const;
}

type SavedState = Pick<CardWithCustomer, "id" | "googleSavedAt">;

/**
 * Google non avvisa quando la tessera viene salvata, ma lo scrive sull'oggetto
 * (hasUsers): lo si legge a ogni aggiornamento e con refreshSaved.
 */
async function recordSaved(card: SavedState, object: Record<string, unknown> | null) {
  const saved = object?.hasUsers === true;
  if (!object || saved === Boolean(card.googleSavedAt)) return saved;
  await getDb().update(loyaltyCards).set({ googleSavedAt: saved ? new Date() : null }).where(eq(loyaltyCards.id, card.id));
  return saved;
}

async function refreshSaved(card: SavedState) {
  const result = await call("GET", `/loyaltyObject/${encodeURIComponent(objectId(card.id))}`);
  if (!result.ok && result.status !== 404) failed("lettura tessera", result);
  return result.ok ? recordSaved(card, result.data) : false;
}

/** Dopo il tocco su «Aggiungi»: controlla per un paio di minuti se la tessera è stata salvata. */
export async function waitForSave(cardId: string) {
  for (const seconds of [10, 20, 30, 60]) {
    await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
    if (await refreshSaved({ id: cardId, googleSavedAt: null })) return;
  }
}

/** Lavoro periodico: tessere preparate su Google di cui non si sa ancora se sono state salvate. */
export async function refreshUnconfirmed() {
  if (!getGoogleWalletConfig().configured) return;
  const cards = await getDb()
    .select({ id: loyaltyCards.id, googleSavedAt: loyaltyCards.googleSavedAt })
    .from(loyaltyCards)
    .where(and(isNotNull(loyaltyCards.googleWalletAt), isNull(loyaltyCards.googleSavedAt)))
    .orderBy(desc(loyaltyCards.googleWalletAt))
    .limit(50);
  for (const card of cards) await refreshSaved(card);
}

/** Link "Aggiungi a Google Wallet" per una tessera già creata con upsertObject. */
export async function saveUrl(cardId: string) {
  const { account } = getGoogleWalletConfig();
  if (!account) throw new Error("Google Wallet non configurato");
  const base = appUrl();
  const jwt = await new SignJWT({
    aud: "google",
    typ: "savetowallet",
    origins: [base],
    payload: { loyaltyObjects: [{ id: objectId(cardId) }] },
  })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(account.client_email)
    .setIssuedAt()
    .sign(await privateKey(account));
  return `https://pay.google.com/gp/v/save/${jwt}`;
}

/** Prepara la tessera su Google e restituisce il link per salvarla. */
export async function prepareSave(business: BusinessInfo, card: CardWithCustomer) {
  await upsertClass(business);
  await upsertObject(business, card);
  if (!card.googleWalletAt) {
    await getDb().update(loyaltyCards).set({ googleWalletAt: new Date() }).where(eq(loyaltyCards.id, card.id));
  }
  return saveUrl(card.id);
}

/**
 * Messaggio con notifica Android su una tessera. Si usa per tessera (non sulla classe
 * del negozio) così arriva solo a chi ha dato il consenso alle promozioni.
 */
export async function addObjectMessage(cardId: string, header: string, body: string, messageId: string) {
  const result = await call("POST", `/loyaltyObject/${encodeURIComponent(objectId(cardId))}/addMessage`, {
    message: { id: messageId, header, body, messageType: "TEXT_AND_NOTIFY" },
  });
  if (!result.ok && result.status !== 404) failed("messaggio", result);
}

/** Tessera eliminata (uscita dal negozio o account cancellato): su Google diventa inattiva. */
export async function deactivateObject(cardId: string) {
  const result = await call("PATCH", `/loyaltyObject/${encodeURIComponent(objectId(cardId))}`, { state: "INACTIVE" });
  if (!result.ok && result.status !== 404) failed("disattivazione tessera", result);
}

/** Tessere (tra quelle indicate) che sono anche su Google Wallet. */
export async function googleCardIds(cardIds: string[]) {
  if (cardIds.length === 0) return [];
  const rows = await getDb()
    .select({ id: loyaltyCards.id })
    .from(loyaltyCards)
    .where(and(inArray(loyaltyCards.id, cardIds), isNotNull(loyaltyCards.googleWalletAt)));
  return rows.map((row) => row.id);
}
