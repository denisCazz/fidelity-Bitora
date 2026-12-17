import { and, eq, gt, isNull } from "drizzle-orm";
import { hashSecret } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { businessInvites, businesses } from "@/lib/db/schema";

/** Invito ancora valido (non usato, non scaduto) dal token del link. */
export async function findInvite(token: string) {
  const [row] = await getDb()
    .select({ invite: businessInvites, businessName: businesses.name })
    .from(businessInvites)
    .innerJoin(businesses, eq(businesses.id, businessInvites.businessId))
    .where(
      and(
        eq(businessInvites.tokenHash, hashSecret(token)),
        isNull(businessInvites.acceptedAt),
        gt(businessInvites.expiresAt, new Date()),
      ),
    );
  return row ? { ...row.invite, businessName: row.businessName } : null;
}
