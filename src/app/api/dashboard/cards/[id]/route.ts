import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, requireStaffApi } from "@/lib/api";
import { isBusinessActive } from "@/lib/billing";
import { deleteCards } from "@/lib/privacy-ops";
import { adjustStamps, countDevices, getCard, getCardForBusiness, redeemReward } from "@/lib/loyalty";

const schema = z.object({ action: z.enum(["stamp", "unstamp", "redeem"]) });

/** Una visita più vecchia non serve a evitare i doppi timbri. */
const RECENT_VISIT_MS = 12 * 60 * 60 * 1000;

/** Tessera inquadrata in cassa. */
export async function GET(_request: Request, context: RouteContext<"/api/dashboard/cards/[id]">) {
  const { id } = await context.params;
  const card = await getCard(id);
  const { ctx, denied } = await requireStaffApi({ businessId: card?.businessId ?? "-", app: true });
  if (denied) return card || denied.status === 401 ? denied : jsonError("Tessera non trovata: forse il cliente l'ha eliminata.", 404);
  if (!card) return jsonError("Tessera non trovata", 404);
  const age = card.lastVisitAt ? Date.now() - card.lastVisitAt.getTime() : Infinity;
  return NextResponse.json({
    card: {
      id: card.id,
      name: `${card.customer.firstName} ${card.customer.lastName}`.trim(),
      shop: ctx.business.name,
      logo: ctx.business.hasLogo ? `/api/logo/${ctx.business.id}` : null,
      stamps: card.stamps,
      design: ctx.business.design,
      minutesAgo: age < RECENT_VISIT_MS ? Math.max(0, Math.floor(age / 60_000)) : null,
    },
  });
}

/**
 * Timbri e premi (titolari e staff). Si lavora sul negozio della tessera, purché
 * l'utente ne sia membro: così il QR di un cliente funziona anche se nel pannello
 * è aperto un altro dei propri negozi.
 */
export async function PATCH(request: Request, context: RouteContext<"/api/dashboard/cards/[id]">) {
  const { id } = await context.params;
  const card = await getCard(id);
  const { ctx, denied } = await requireStaffApi({ businessId: card?.businessId ?? "-", app: true });
  if (denied) return card ? denied : jsonError("Tessera non trovata", 404);
  if (!card) return jsonError("Tessera non trovata", 404);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Azione non valida");
  if (!isBusinessActive(ctx.business)) {
    return jsonError("Abbonamento scaduto: il titolare deve rinnovarlo per continuare a dare timbri.", 402);
  }

  const action = parsed.data.action;
  let result: { pushed: number; google: number } | null = null;
  if (action === "stamp") result = await adjustStamps(card, 1, "visit", ctx.user.id);
  if (action === "unstamp") {
    if (card.stamps === 0) return jsonError("Nessun timbro da togliere");
    result = await adjustStamps(card, -1, "manual", ctx.user.id);
  }
  if (action === "redeem") {
    result = await redeemReward(card, ctx.business.design.goal, ctx.user.id);
    if (!result) return jsonError("Timbri insufficienti per il premio");
  }
  const updated = await getCardForBusiness(ctx.business.id, id);
  return NextResponse.json({
    ok: true,
    card: { stamps: updated?.stamps ?? 0, rewardsRedeemed: updated?.rewardsRedeemed ?? 0 },
    // Telefoni con la tessera nel Wallet e quanti hanno ricevuto la notifica.
    devices: await countDevices(id),
    pushed: result?.pushed ?? 0,
    google: Boolean(updated?.googleSavedAt),
  });
}

/** Elimina la tessera dal negozio (solo titolari). L'account del cliente resta. */
export async function DELETE(_request: Request, context: RouteContext<"/api/dashboard/cards/[id]">) {
  const { ctx, denied } = await requireStaffApi({ role: "owner" });
  if (denied) return denied;
  const { id } = await context.params;
  if (!(await getCardForBusiness(ctx.business.id, id))) return jsonError("Tessera non trovata", 404);
  await deleteCards([id]);
  return NextResponse.json({ ok: true });
}
