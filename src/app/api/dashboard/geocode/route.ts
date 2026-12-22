import { NextResponse } from "next/server";
import { z } from "zod";
import { rateLimit } from "@/lib/anti-spam";
import { jsonError, requireStaffApi } from "@/lib/api";
import { geocodeAddress } from "@/lib/geocode";

const schema = z.object({ address: z.string().trim().min(5).max(160) });

/** Cerca le coordinate dell'indirizzo del negozio. Non salva nulla: conferma il titolare. */
export async function POST(request: Request) {
  const { ctx, denied } = await requireStaffApi({ role: "owner" });
  if (denied) return denied;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Scrivi l'indirizzo completo, con il comune");
  if (!rateLimit(`geocode:${ctx.business.id}`, 10, 10 * 60 * 1000)) {
    return jsonError("Troppe ricerche: riprova tra qualche minuto", 429);
  }
  try {
    return NextResponse.json({ results: await geocodeAddress(parsed.data.address) });
  } catch (error) {
    console.error("[geocode] ricerca indirizzo", error);
    return jsonError("Ricerca non disponibile al momento: riprova o inserisci le coordinate a mano", 502);
  }
}
