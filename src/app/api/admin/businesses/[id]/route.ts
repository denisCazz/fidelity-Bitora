import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireAdminApi } from "@/lib/admin";
import { jsonError } from "@/lib/api";
import { getBusinessById } from "@/lib/business";
import { deleteBusiness } from "@/lib/business-delete";
import { getDb } from "@/lib/db";
import { businesses } from "@/lib/db/schema";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("extend_trial"), days: z.number().int().min(1).max(365) }),
  z.object({ action: z.literal("set_free") }),
  z.object({ action: z.literal("set_trial") }),
]);

/**
 * Azioni dell'amministratore sull'abbonamento di un negozio: prolunga la prova,
 * rendi gratuito, torna in prova. Gli abbonamenti Stripe si gestiscono su Stripe.
 */
export async function PATCH(request: Request, context: RouteContext<"/api/admin/businesses/[id]">) {
  const { user, denied } = await requireAdminApi();
  if (denied) return denied;
  const { id } = await context.params;
  const business = await getBusinessById(id);
  if (!business) return jsonError("Negozio non trovato", 404);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Azione non valida");
  const data = parsed.data;

  let update: Partial<typeof businesses.$inferInsert> = {};
  if (data.action === "extend_trial") {
    const from = business.trialEndsAt && business.trialEndsAt > new Date() ? business.trialEndsAt : new Date();
    update = { subscriptionStatus: "trialing", trialEndsAt: new Date(from.getTime() + data.days * 24 * 60 * 60 * 1000) };
  }
  if (data.action === "set_free") update = { subscriptionStatus: "free" };
  if (data.action === "set_trial") update = { subscriptionStatus: "trialing" };
  await getDb().update(businesses).set(update).where(eq(businesses.id, id));
  console.log(`[admin] ${user.email}: ${data.action} su ${business.name}`);
  return NextResponse.json({ ok: true });
}

/** Cancella un negozio con tessere e timbri; l'abbonamento Stripe viene chiuso. */
export async function DELETE(_request: Request, context: RouteContext<"/api/admin/businesses/[id]">) {
  const { user, denied } = await requireAdminApi();
  if (denied) return denied;
  const { id } = await context.params;
  try {
    if (!(await deleteBusiness(id, `da admin ${user.id.slice(0, 8)}`))) return jsonError("Negozio non trovato", 404);
  } catch (error) {
    console.error("[admin] cancellazione negozio", error);
    return jsonError("Cancellazione non riuscita: controlla l'abbonamento su Stripe e riprova.", 502);
  }
  return NextResponse.json({ ok: true });
}
