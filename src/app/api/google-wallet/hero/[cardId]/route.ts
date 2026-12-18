import { getBusinessById } from "@/lib/business";
import { getCard } from "@/lib/loyalty";
import { renderStripPng } from "@/lib/wallet/images";

/**
 * Fascia con i timbri della tessera per Google Wallet (heroImage, 1032×336).
 * L'URL cambia a ogni timbro (?v=…), così Google scarica la versione nuova.
 */
export async function GET(_request: Request, context: RouteContext<"/api/google-wallet/hero/[cardId]">) {
  const { cardId } = await context.params;
  const card = await getCard(cardId);
  const business = card ? await getBusinessById(card.businessId) : null;
  if (!card || !business) return new Response(null, { status: 404 });
  const png = await renderStripPng(business.design, card.stamps, 1032, 336);
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" },
  });
}
