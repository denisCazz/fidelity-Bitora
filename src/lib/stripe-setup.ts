import { appUrl } from "@/lib/config";
import { getSetting, setSetting } from "@/lib/platform-settings";
import { stripe, stripeConfigured } from "@/lib/stripe";

/**
 * Configura Stripe da solo, partendo dalla sola STRIPE_SECRET_KEY:
 * - webhook verso APP_URL/api/stripe/webhook (il segreto si salva nel database);
 * - configurazione del portale clienti (carta, fatture, disdetta).
 * Gira all'avvio dell'app ed è idempotente.
 */
export const WEBHOOK_EVENTS = [
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
];
const SECRET_SETTING = "stripe_webhook_secret";
const ENDPOINT_SETTING = "stripe_webhook_endpoint";

type Endpoint = { id: string; url: string; status: string; enabled_events: string[]; secret?: string };
type List<T> = { data: T[]; has_more: boolean };

export function stripeMode() {
  const key = process.env.STRIPE_SECRET_KEY?.trim() ?? "";
  if (!key) return null;
  return key.includes("_live_") ? "live" : "test";
}

/** Segreto del webhook: quello del webhook creato dall'app, altrimenti la variabile d'ambiente. */
export async function webhookSecret() {
  return (await getSetting(SECRET_SETTING)) || process.env.STRIPE_WEBHOOK_SECRET?.trim() || null;
}

async function ensureWebhook() {
  const url = `${appUrl()}/api/stripe/webhook`;
  const list = await stripe<List<Endpoint>>("GET", "/webhook_endpoints", { limit: 100 });
  const existing = list.data.find((endpoint) => endpoint.url === url);
  const storedId = await getSetting(ENDPOINT_SETTING);
  const haveSecret = Boolean(await getSetting(SECRET_SETTING));

  if (existing && existing.id === storedId && haveSecret) {
    const missing = WEBHOOK_EVENTS.filter((event) => !existing.enabled_events.includes(event) && !existing.enabled_events.includes("*"));
    if (missing.length > 0 || existing.status !== "enabled") {
      await stripe("POST", `/webhook_endpoints/${existing.id}`, { enabled_events: WEBHOOK_EVENTS, disabled: false });
    }
    return "ok";
  }
  // Il segreto si legge solo alla creazione: un webhook già esistente con segreto impostato a mano va bene,
  // altrimenti si disattiva e se ne crea uno nuovo.
  if (existing && process.env.STRIPE_WEBHOOK_SECRET) return "ok";
  if (existing) await stripe("POST", `/webhook_endpoints/${existing.id}`, { disabled: true });

  const created = await stripe<Endpoint>("POST", "/webhook_endpoints", {
    url,
    enabled_events: WEBHOOK_EVENTS,
    description: "Fidelity by Bitora: stato degli abbonamenti dei negozi",
  });
  if (!created.secret) throw new Error("Stripe non ha restituito il segreto del webhook");
  await setSetting(SECRET_SETTING, created.secret);
  await setSetting(ENDPOINT_SETTING, created.id);
  console.log(`[stripe] webhook creato (${created.id})`);
  return "created";
}

async function ensurePortal() {
  const list = await stripe<List<{ id: string; is_default: boolean; active: boolean }>>("GET", "/billing_portal/configurations", {
    limit: 10,
    is_default: true,
  });
  if (list.data.some((config) => config.is_default && config.active)) return "ok";
  await stripe("POST", "/billing_portal/configurations", {
    business_profile: { headline: "Fidelity by Bitora: gestisci il tuo abbonamento" },
    default_return_url: `${appUrl()}/dashboard/abbonamento`,
    features: {
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      customer_update: { enabled: true, allowed_updates: ["email", "address", "tax_id"] },
      subscription_cancel: { enabled: true, mode: "at_period_end" },
    },
  });
  console.log("[stripe] portale clienti configurato");
  return "created";
}

export async function ensureStripeSetup() {
  if (!stripeConfigured()) return null;
  const webhook = await ensureWebhook();
  const portal = await ensurePortal();
  return { webhook, portal, mode: stripeMode() };
}

/** Stato per il pannello admin. */
export async function stripeStatus() {
  if (!stripeConfigured()) return { configured: false as const };
  try {
    const account = await stripe<{ id: string; settings?: { dashboard?: { display_name?: string } }; charges_enabled?: boolean }>("GET", "/account");
    return {
      configured: true as const,
      mode: stripeMode(),
      account: account.settings?.dashboard?.display_name || account.id,
      chargesEnabled: account.charges_enabled ?? null,
      webhook: Boolean(await webhookSecret()),
    };
  } catch (error) {
    return { configured: true as const, error: error instanceof Error ? error.message : String(error) };
  }
}
