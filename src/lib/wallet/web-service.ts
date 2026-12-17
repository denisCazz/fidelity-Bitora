import { eq } from "drizzle-orm";
import { safeEqual } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { loyaltyCards } from "@/lib/db/schema";
import { getWalletConfig } from "./config";

/** Verifica l'header `Authorization: ApplePass <token>` mandato da Wallet. */
export async function authorizedCard(request: Request, passTypeId: string, serial: string) {
  const config = getWalletConfig();
  if (!config.configured || passTypeId !== config.passTypeId) return null;
  const match = (request.headers.get("authorization") ?? "").match(/^ApplePass\s+(.+)$/);
  if (!match) return null;
  const [card] = await getDb().select().from(loyaltyCards).where(eq(loyaltyCards.id, serial));
  if (!card || !safeEqual(card.authToken, match[1].trim())) return null;
  return card;
}

export function pkpassResponse(buffer: Buffer, lastModified: Date, filename = "tessera.pkpass") {
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.apple.pkpass",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Last-Modified": lastModified.toUTCString(),
      "Cache-Control": "no-store",
    },
  });
}
