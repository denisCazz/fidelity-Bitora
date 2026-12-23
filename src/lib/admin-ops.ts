import { and, eq, inArray, ne } from "drizzle-orm";
import { deleteBusiness } from "@/lib/business-delete";
import { getDb } from "@/lib/db";
import { businessMembers, users } from "@/lib/db/schema";

/** Negozi che resterebbero senza titolare se l'utente venisse cancellato. */
async function soleOwnedBusinesses(userId: string) {
  const db = getDb();
  const owned = await db
    .select({ id: businessMembers.businessId })
    .from(businessMembers)
    .where(and(eq(businessMembers.userId, userId), eq(businessMembers.role, "owner")));
  if (owned.length === 0) return [];
  const ids = owned.map((row) => row.id);
  const others = await db
    .select({ id: businessMembers.businessId })
    .from(businessMembers)
    .where(and(inArray(businessMembers.businessId, ids), eq(businessMembers.role, "owner"), ne(businessMembers.userId, userId)));
  const shared = new Set(others.map((row) => row.id));
  return ids.filter((id) => !shared.has(id));
}

/**
 * Cancella un utente dei pannelli e i negozi di cui è l'unico titolare
 * (abbonamento Stripe chiuso, tessere dei clienti eliminate).
 */
export async function deleteUser(userId: string, reason: string) {
  for (const id of await soleOwnedBusinesses(userId)) await deleteBusiness(id, reason);
  await getDb().delete(users).where(eq(users.id, userId));
}
