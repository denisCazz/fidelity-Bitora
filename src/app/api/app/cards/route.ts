import { NextResponse } from "next/server";
import { jsonError, requireStaffApi } from "@/lib/api";
import { searchBusinessCards } from "@/lib/loyalty";

const MAX_RESULTS = 50;

/** Ricerca dei clienti di un negozio dall'app: ?shop=…&q=… (senza q, i più recenti). */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const shop = params.get("shop");
  if (!shop) return jsonError("Negozio mancante");
  const { ctx, denied } = await requireStaffApi({ businessId: shop, app: true });
  if (denied) return denied;
  const { cards, total } = await searchBusinessCards(ctx.business.id, params.get("q") ?? "", { limit: MAX_RESULTS, offset: 0 });
  return NextResponse.json({
    total,
    cards: cards.map((card) => ({
      id: card.id,
      name: `${card.customer.firstName} ${card.customer.lastName}`.trim(),
      stamps: card.stamps,
      goal: ctx.business.design.goal,
      lastVisitAt: card.lastVisitAt?.toISOString() ?? null,
    })),
  });
}
