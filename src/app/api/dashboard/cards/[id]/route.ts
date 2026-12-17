import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { jsonError, requireBusinessApi } from "@/lib/api";
import { getDb } from "@/lib/db";
import { loyaltyCards } from "@/lib/db/schema";
import { adjustStamps, getCardForBusiness, redeemReward } from "@/lib/loyalty";

const schema = z.object({ action: z.enum(["stamp", "unstamp", "redeem"]) });

/** Timbri e premi. Ogni tessera è cercata solo tra quelle dell'azienda collegata. */
export async function PATCH(request: Request, context: RouteContext<"/api/dashboard/cards/[id]">) {
  const { business, denied } = await requireBusinessApi();
  if (denied) return denied;
  const { id } = await context.params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Azione non valida");

  const card = await getCardForBusiness(business.id, id);
  if (!card) return jsonError("Tessera non trovata", 404);

  const action = parsed.data.action;
  if (action === "stamp") await adjustStamps(card, 1, "visit");
  if (action === "unstamp") {
    if (card.stamps === 0) return jsonError("Nessun timbro da togliere");
    await adjustStamps(card, -1, "manual");
  }
  if (action === "redeem" && !(await redeemReward(card, business.design.goal))) {
    return jsonError("Timbri insufficienti per il premio");
  }
  return NextResponse.json({ ok: true, card: await getCardForBusiness(business.id, id) });
}

export async function DELETE(_request: Request, context: RouteContext<"/api/dashboard/cards/[id]">) {
  const { business, denied } = await requireBusinessApi();
  if (denied) return denied;
  const { id } = await context.params;
  await getDb()
    .delete(loyaltyCards)
    .where(and(eq(loyaltyCards.id, id), eq(loyaltyCards.businessId, business.id)));
  return NextResponse.json({ ok: true });
}
