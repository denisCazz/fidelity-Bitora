import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { businesses, loyaltyCards, walletRegistrations } from "@/lib/db/schema";
import { getWalletConfig } from "@/lib/wallet/config";

/** Elenco dei pass di questo dispositivo cambiati dopo `passesUpdatedSince`. */
export async function GET(
  request: Request,
  context: RouteContext<"/api/wallet/v1/devices/[deviceId]/registrations/[passTypeId]">,
) {
  const { deviceId, passTypeId } = await context.params;
  if (passTypeId !== getWalletConfig().passTypeId) return new Response(null, { status: 404 });

  const since = new URL(request.url).searchParams.get("passesUpdatedSince");
  const sinceDate = since ? new Date(since) : null;

  const rows = await getDb()
    .select({ serial: loyaltyCards.id, cardUpdated: loyaltyCards.updatedAt, businessUpdated: businesses.updatedAt })
    .from(walletRegistrations)
    .innerJoin(loyaltyCards, eq(loyaltyCards.id, walletRegistrations.serial))
    .innerJoin(businesses, eq(businesses.id, loyaltyCards.businessId))
    .where(eq(walletRegistrations.deviceLibraryId, deviceId));

  // Un pass cambia se cambia la tessera o la grafica/i messaggi dell'azienda.
  const changed = rows
    .map((row) => ({
      serial: row.serial,
      updatedAt: row.cardUpdated > row.businessUpdated ? row.cardUpdated : row.businessUpdated,
    }))
    .filter((row) => !sinceDate || Number.isNaN(sinceDate.getTime()) || row.updatedAt > sinceDate);
  if (changed.length === 0) return new Response(null, { status: 204 });

  const latest = changed.reduce((max, row) => (row.updatedAt > max ? row.updatedAt : max), changed[0].updatedAt);
  return Response.json({ serialNumbers: changed.map((row) => row.serial), lastUpdated: latest.toISOString() });
}
