import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { ACTIVE_BUSINESS_COOKIE, USER_COOKIE, cookieOptions, createUserToken } from "@/lib/auth";
import { uniqueSlug } from "@/lib/business";
import { TRIAL_DAYS } from "@/lib/billing";
import { defaultDesign } from "@/lib/card-design";
import { getDb } from "@/lib/db";
import { businesses, businessMembers, users } from "@/lib/db/schema";
import type { BusinessLegal } from "@/lib/legal";

export async function withUserSession(response: NextResponse, userId: string, activeBusinessId?: string) {
  const [user] = await getDb().select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, userId));
  if (!user) throw new Error("Utente non trovato");
  response.cookies.set(USER_COOKIE, await createUserToken(userId, user.passwordHash), cookieOptions(30));
  if (activeBusinessId) setActiveBusiness(response, activeBusinessId);
  return response;
}

export function setActiveBusiness(response: NextResponse, businessId: string) {
  response.cookies.set(ACTIVE_BUSINESS_COOKIE, businessId, cookieOptions(365));
  return response;
}

/** Nuovo negozio in bozza con l'utente come titolare. */
export async function createBusinessFor(userId: string, name: string, legal: BusinessLegal | null = null) {
  const id = crypto.randomUUID();
  const db = getDb();
  await db.transaction(async (tx) => {
    await tx.insert(businesses).values({
      id,
      slug: await uniqueSlug(name),
      name,
      design: defaultDesign(name),
      legal,
      subscriptionStatus: "trialing",
      trialEndsAt: new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000),
    });
    await tx.insert(businessMembers).values({ businessId: id, userId, role: "owner" });
  });
  return id;
}
