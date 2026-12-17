import { eq } from "drizzle-orm";
import { safeEqual } from "@/lib/auth";
import { getBusinessById, slugify } from "@/lib/business";
import { getDb } from "@/lib/db";
import { loyaltyCards } from "@/lib/db/schema";
import { passLastModified, renderCardPass } from "@/lib/loyalty";
import { pkpassResponse } from "@/lib/wallet/web-service";

/** Download del .pkpass dal link personale (pagina della tessera o email). */
export async function GET(request: Request, context: RouteContext<"/api/pass/[serial]">) {
  const { serial } = await context.params;
  const token = new URL(request.url).searchParams.get("t") ?? "";
  const [card] = await getDb().select().from(loyaltyCards).where(eq(loyaltyCards.id, serial));
  if (!card || !safeEqual(token, card.authToken)) return new Response("Tessera non trovata", { status: 404 });
  const business = await getBusinessById(card.businessId);
  if (!business) return new Response("Tessera non trovata", { status: 404 });

  try {
    const buffer = await renderCardPass(card, business);
    return pkpassResponse(buffer, passLastModified(card, business), `${slugify(business.name)}.pkpass`);
  } catch (error) {
    console.error("[wallet] generazione pass fallita", error);
    return new Response("Tessera Apple Wallet non disponibile al momento", { status: 503 });
  }
}
