import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { jsonError, requireStaffApi } from "@/lib/api";
import { getDb } from "@/lib/db";
import { businesses } from "@/lib/db/schema";
import { stripe, stripeConfigured } from "@/lib/stripe";

/**
 * Disdetta dell'abbonamento con un clic (solo titolari): effetto a fine periodo pagato
 * (o a fine prova), nessun altro addebito. Con resume: true la disdetta si annulla.
 */
export async function POST(request: Request) {
  const { ctx, denied } = await requireStaffApi({ role: "owner" });
  if (denied) return denied;
  const parsed = z.object({ resume: z.boolean().optional().default(false) }).safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return jsonError("Richiesta non valida");
  const { business } = ctx;
  if (!business.stripeSubscriptionId || business.subscriptionStatus === "canceled") {
    return jsonError("Non c'è un abbonamento attivo da disdire.");
  }
  if (!stripeConfigured()) return jsonError("Pagamenti non disponibili al momento, riprova più tardi.", 503);
  const cancel = !parsed.data.resume;
  try {
    await stripe("POST", `/subscriptions/${business.stripeSubscriptionId}`, { cancel_at_period_end: cancel });
  } catch (error) {
    console.error("[stripe] disdetta", error);
    return jsonError("Operazione non riuscita, riprova tra poco.", 502);
  }
  await getDb().update(businesses).set({ cancelAtPeriodEnd: cancel }).where(eq(businesses.id, business.id));
  console.log(`[stripe] negozio ${business.id.slice(0, 8)}: ${cancel ? "disdetta programmata" : "disdetta annullata"}`);
  return NextResponse.json({ ok: true });
}
