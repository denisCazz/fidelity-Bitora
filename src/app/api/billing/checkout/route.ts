import { NextResponse } from "next/server";
import { jsonError, requireStaffApi } from "@/lib/api";
import { z } from "zod";
import { plansFor } from "@/lib/billing";
import { appUrl } from "@/lib/config";
import { stripe, stripeConfigured } from "@/lib/stripe";
import { ensureStripeSetup } from "@/lib/stripe-setup";

/**
 * Attiva l'abbonamento (solo titolari): Stripe Checkout, piano mensile o annuale.
 * Se la prova è ancora in corso, il primo addebito parte alla fine della prova.
 */
export async function POST(request: Request) {
  const { ctx, denied } = await requireStaffApi({ role: "owner" });
  if (denied) return denied;
  const parsed = z.object({ plan: z.enum(["monthly", "yearly"]).optional().default("monthly") }).safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return jsonError("Piano non valido");
  if (!stripeConfigured()) return jsonError("Pagamenti online non ancora attivi: contatta Bitora.", 503);
  const { business, user } = ctx;
  if (business.subscriptionStatus === "active" || business.subscriptionStatus === "free") {
    return jsonError("L'abbonamento è già attivo.");
  }

  const base = appUrl();
  const plan = plansFor(ctx.business)[parsed.data.plan];
  // Stripe accetta una fine prova almeno 48 ore nel futuro.
  const trialEnd = business.trialEndsAt && business.trialEndsAt.getTime() > Date.now() + 49 * 60 * 60 * 1000
    ? Math.floor(business.trialEndsAt.getTime() / 1000)
    : undefined;
  try {
    await ensureStripeSetup();
    const session = await stripe<{ url: string }>("POST", "/checkout/sessions", {
      mode: "subscription",
      locale: "it",
      client_reference_id: business.id,
      ...(business.stripeCustomerId ? { customer: business.stripeCustomerId } : { customer_email: user.email }),
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: plan.cents,
            // Prezzo IVA inclusa: l'importo è il totale addebitato.
            tax_behavior: "inclusive",
            recurring: { interval: plan.interval },
            product_data: {
              name: `Fidelity by Bitora · ${business.name} (${plan.interval === "year" ? "annuale" : "mensile"})`,
            },
          },
        },
      ],
      subscription_data: { metadata: { business_id: business.id, plan: plan.id }, ...(trialEnd ? { trial_end: trialEnd } : {}) },
      metadata: { business_id: business.id },
      allow_promotion_codes: true,
      success_url: `${base}/dashboard/abbonamento?ok=1`,
      cancel_url: `${base}/dashboard/abbonamento`,
    });
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("[stripe] checkout", error);
    return jsonError("Pagamento non disponibile al momento, riprova tra poco.", 502);
  }
}
