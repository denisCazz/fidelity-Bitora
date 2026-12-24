import { after, NextResponse } from "next/server";
import { safeEqual } from "@/lib/auth";
import { getBusinessById } from "@/lib/business";
import { getGoogleWalletConfig, prepareSave, waitForSave } from "@/lib/google-wallet";
import { getCard } from "@/lib/loyalty";

/**
 * "Aggiungi a Google Wallet": crea/aggiorna la tessera su Google e rimanda al
 * link firmato. Protetto dallo stesso token personale del download Apple.
 */
export async function GET(request: Request, context: RouteContext<"/api/google-wallet/save/[cardId]">) {
  const { cardId } = await context.params;
  const token = new URL(request.url).searchParams.get("t") ?? "";
  const card = await getCard(cardId);
  if (!card || !safeEqual(token, card.authToken)) return new Response("Tessera non trovata", { status: 404 });
  const google = getGoogleWalletConfig();
  if (!google.configured || !google.public) return new Response("Google Wallet in arrivo prossimamente", { status: 503 });
  const business = await getBusinessById(card.businessId);
  if (!business) return new Response("Tessera non trovata", { status: 404 });

  try {
    const url = await prepareSave(business, card);
    after(() => waitForSave(card.id).catch((error) => console.error("[google-wallet] verifica salvataggio", error)));
    return NextResponse.redirect(url, 303);
  } catch (error) {
    console.error("[google-wallet] preparazione tessera fallita", error);
    return new Response("Google Wallet non disponibile al momento, riprova tra poco.", { status: 503 });
  }
}
