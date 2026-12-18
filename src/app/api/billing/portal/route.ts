import { NextResponse } from "next/server";
import { jsonError, requireStaffApi } from "@/lib/api";
import { appUrl } from "@/lib/config";
import { stripe, stripeConfigured } from "@/lib/stripe";

/** Gestione dell'abbonamento su Stripe: carta, fatture, disdetta (solo titolari). */
export async function POST() {
  const { ctx, denied } = await requireStaffApi({ role: "owner" });
  if (denied) return denied;
  if (!stripeConfigured() || !ctx.business.stripeCustomerId) return jsonError("Nessun abbonamento da gestire.");
  try {
    const session = await stripe<{ url: string }>("POST", "/billing_portal/sessions", {
      customer: ctx.business.stripeCustomerId,
      locale: "it",
      return_url: `${appUrl()}/dashboard/abbonamento`,
    });
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("[stripe] portal", error);
    return jsonError("Gestione pagamenti non disponibile al momento.", 502);
  }
}
