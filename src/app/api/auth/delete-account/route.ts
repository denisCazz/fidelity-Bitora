import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { jsonError } from "@/lib/api";
import { ACTIVE_BUSINESS_COOKIE, USER_COOKIE } from "@/lib/auth";
import { currentUserId } from "@/lib/user-session";
import { listMemberships } from "@/lib/business";
import { getDb } from "@/lib/db";
import { businessMembers, users } from "@/lib/db/schema";

/**
 * Cancella l'account di un titolare o di un membro dello staff. Se è l'unico titolare
 * di un negozio, prima deve cancellare il negozio o nominare un altro titolare.
 */
export async function POST(request: Request) {
  const userId = await currentUserId();
  if (!userId) return jsonError("Non autorizzato", 401);
  const parsed = z.object({ confirm: z.literal("ELIMINA") }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Scrivi ELIMINA per confermare.");

  const db = getDb();
  for (const membership of (await listMemberships(userId)).filter((item) => item.role === "owner")) {
    const owners = await db
      .select({ userId: businessMembers.userId })
      .from(businessMembers)
      .where(eq(businessMembers.businessId, membership.businessId));
    const others = owners.filter((row) => row.userId !== userId);
    const otherOwners = await Promise.all(
      others.map(async (row) => (await listMemberships(row.userId)).some((m) => m.businessId === membership.businessId && m.role === "owner")),
    );
    if (!otherOwners.some(Boolean)) {
      return jsonError(`Sei l'unico titolare di «${membership.name}»: cancella prima il negozio o nomina un altro titolare.`, 409);
    }
  }
  await db.delete(users).where(eq(users.id, userId));
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(USER_COOKIE);
  response.cookies.delete(ACTIVE_BUSINESS_COOKIE);
  return response;
}
