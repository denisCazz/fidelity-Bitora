import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getClientIp, rateLimit } from "@/lib/anti-spam";
import { jsonError } from "@/lib/api";
import { checkPassword, hashPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { businessInvites, businessMembers, users } from "@/lib/db/schema";
import { findInvite } from "@/lib/invites";
import { LEGAL_VERSION } from "@/lib/legal";
import { withUserSession } from "@/lib/staff";

const schema = z.object({
  token: z.string().max(200),
  name: z.string().trim().max(120).optional().default(""),
  password: z.string().max(200),
  acceptTerms: z.boolean().optional().default(false),
});

/**
 * Accetta l'invito: se l'email ha già un account serve la sua password,
 * altrimenti si crea l'account con nome e password.
 */
export async function POST(request: Request) {
  if (!rateLimit(`invite:${getClientIp(request)}`, 10, 15 * 60 * 1000)) return jsonError("Troppi tentativi.", 429);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Dati non validi");
  const invite = await findInvite(parsed.data.token);
  if (!invite) return jsonError("Invito scaduto o già usato", 404);

  const db = getDb();
  const [existing] = await db.select().from(users).where(eq(users.email, invite.email));
  let userId: string;
  if (existing) {
    if (!(await checkPassword(parsed.data.password, existing.passwordHash))) return jsonError("Password non corretta", 401);
    userId = existing.id;
  } else {
    if (!parsed.data.acceptTerms) return jsonError("Per continuare accetta i Termini di servizio.");
    if (parsed.data.name.length < 2 || parsed.data.password.length < 8) {
      return jsonError("Scrivi il tuo nome e una password di almeno 8 caratteri");
    }
    userId = crypto.randomUUID();
    await db.insert(users).values({
      id: userId,
      email: invite.email,
      name: parsed.data.name,
      passwordHash: await hashPassword(parsed.data.password),
      termsAcceptedAt: new Date(),
      termsVersion: LEGAL_VERSION,
    });
  }

  await db.transaction(async (tx) => {
    const [member] = await tx
      .select()
      .from(businessMembers)
      .where(and(eq(businessMembers.businessId, invite.businessId), eq(businessMembers.userId, userId)));
    if (!member) await tx.insert(businessMembers).values({ businessId: invite.businessId, userId, role: invite.role });
    await tx.update(businessInvites).set({ acceptedAt: new Date() }).where(eq(businessInvites.id, invite.id));
  });
  return withUserSession(NextResponse.json({ ok: true }), userId, invite.businessId);
}
