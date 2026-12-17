import { getBusinessById } from "@/lib/business";
import { getCard, passLastModified, renderCardPass } from "@/lib/loyalty";
import { authorizedCard, pkpassResponse } from "@/lib/wallet/web-service";

/** Wallet scarica la versione aggiornata del pass. */
export async function GET(request: Request, context: RouteContext<"/api/wallet/v1/passes/[passTypeId]/[serial]">) {
  const { passTypeId, serial } = await context.params;
  const authorized = await authorizedCard(request, passTypeId, serial);
  const card = authorized ? await getCard(authorized.id) : null;
  if (!card) return new Response(null, { status: 401 });
  const business = await getBusinessById(card.businessId);
  if (!business) return new Response(null, { status: 401 });
  const lastModified = passLastModified(card, business);

  const since = request.headers.get("if-modified-since");
  if (since) {
    const sinceDate = new Date(since);
    // Last-Modified ha precisione al secondo.
    if (!Number.isNaN(sinceDate.getTime()) && Math.floor(lastModified.getTime() / 1000) <= sinceDate.getTime() / 1000) {
      return new Response(null, { status: 304 });
    }
  }
  return pkpassResponse(await renderCardPass(card, business), lastModified);
}
