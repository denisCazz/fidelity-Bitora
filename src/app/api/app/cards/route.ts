import { NextResponse } from "next/server";
import { jsonError, requireStaffApi } from "@/lib/api";
import { listBusinessCards } from "@/lib/loyalty";

const MAX_RESULTS = 50;

/** Ricerca dei clienti di un negozio dall'app: ?shop=…&q=… (senza q, i più recenti). */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const shop = params.get("shop");
  if (!shop) return jsonError("Negozio mancante");
  const { ctx, denied } = await requireStaffApi({ businessId: shop, app: true });
  if (denied) return denied;
  const query = (params.get("q") ?? "").trim().toLowerCase().slice(0, 100);
  const cards = (await listBusinessCards(ctx.business.id)).filter(({ customer }) =>
    `${customer.firstName} ${customer.lastName} ${customer.email} ${customer.phone}`.toLowerCase().includes(query),
  );
  return NextResponse.json({
    total: cards.length,
    cards: cards.slice(0, MAX_RESULTS).map((card) => ({
      id: card.id,
      name: `${card.customer.firstName} ${card.customer.lastName}`.trim(),
      stamps: card.stamps,
      goal: ctx.business.design.goal,
      lastVisitAt: card.lastVisitAt?.toISOString() ?? null,
    })),
  });
}
