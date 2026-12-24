import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { getUser, listMemberships } from "@/lib/business";
import { LEGAL_VERSION } from "@/lib/legal";
import { appUserId } from "@/lib/user-session";

/** Chi ha fatto l'accesso nell'app e i suoi negozi. */
export async function GET() {
  const id = await appUserId();
  const user = id ? await getUser(id) : null;
  if (!user) return jsonError("Accesso scaduto: entra di nuovo.", 401);
  const shops = await listMemberships(user.id);
  return NextResponse.json({
    name: user.name,
    email: user.email,
    // Termini aggiornati: si accettano dal sito.
    termsAccepted: user.termsVersion === LEGAL_VERSION,
    shops: shops.map((shop) => ({ id: shop.businessId, name: shop.name, role: shop.role })),
  });
}
