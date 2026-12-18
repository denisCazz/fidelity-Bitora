import { and, eq, isNotNull, isNull, lt, or } from "drizzle-orm";
import { deleteBusiness } from "@/lib/business-delete";
import { getDb } from "@/lib/db";
import { businessInvites, businesses, customers, loginCodes } from "@/lib/db/schema";
import { RETENTION } from "@/lib/legal";
import { addMinutes } from "@/lib/time";

const daysAgo = (days: number, now: Date) => addMinutes(now, -days * 24 * 60);

/**
 * Conservazione dei dati come dichiarato nell'informativa:
 * codici di accesso, inviti, impronte IP e negozi inattivi da troppo tempo.
 */
export async function runPrivacyCleanup(now = new Date()) {
  const db = getDb();
  await db.delete(loginCodes).where(lt(loginCodes.createdAt, daysAgo(RETENTION.loginCodesDays, now)));
  await db
    .delete(businessInvites)
    .where(
      or(
        lt(businessInvites.expiresAt, daysAgo(RETENTION.invitesDays, now)),
        and(isNotNull(businessInvites.acceptedAt), lt(businessInvites.acceptedAt, daysAgo(RETENTION.invitesDays, now))),
      ),
    );
  await db
    .update(customers)
    .set({ ipHash: null })
    .where(and(isNotNull(customers.ipHash), lt(customers.createdAt, daysAgo(RETENTION.ipHashDays, now))));

  // Negozi sospesi da oltre il periodo di conservazione: prova scaduta senza abbonamento, o abbonamento chiuso.
  const limit = daysAgo(RETENTION.inactiveBusinessDays, now);
  const stale = await db
    .select({ id: businesses.id })
    .from(businesses)
    .where(
      or(
        and(eq(businesses.subscriptionStatus, "trialing"), isNull(businesses.stripeSubscriptionId), lt(businesses.trialEndsAt, limit)),
        and(eq(businesses.subscriptionStatus, "canceled"), lt(businesses.currentPeriodEnd, limit)),
      ),
    );
  for (const { id } of stale) {
    await deleteBusiness(id, `inattivo da oltre ${RETENTION.inactiveBusinessDays} giorni`).catch((error) =>
      console.error("[privacy] cancellazione negozio inattivo", error),
    );
  }
  return { deletedBusinesses: stale.length };
}
