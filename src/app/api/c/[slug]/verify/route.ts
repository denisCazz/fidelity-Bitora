import { NextResponse } from "next/server";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { z } from "zod";
import { getClientIp, rateLimit } from "@/lib/anti-spam";
import { jsonError } from "@/lib/api";
import { createSignupToken, hashCode, safeEqual } from "@/lib/auth";
import { publishedBusiness, withCustomerSession } from "@/lib/customer";
import { getDb } from "@/lib/db";
import { loginCodes } from "@/lib/db/schema";
import { findCardByEmail } from "@/lib/loyalty";

const MAX_ATTEMPTS = 5;

const schema = z.object({
  email: z.string().trim().toLowerCase().max(255),
  code: z.string().trim().regex(/^\d{6}$/),
});

/**
 * Secondo passo: verifica il codice. Se il cliente ha già la tessera entra subito;
 * altrimenti riceve un token per completare l'iscrizione.
 */
export async function POST(request: Request, context: RouteContext<"/api/c/[slug]/verify">) {
  const { slug } = await context.params;
  const business = await publishedBusiness(slug);
  if (!business) return jsonError("Tessera non disponibile", 404);
  if (!rateLimit(`verify:${getClientIp(request)}`, 20, 15 * 60 * 1000)) {
    return jsonError("Troppi tentativi. Riprova tra qualche minuto.", 429);
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Il codice è di 6 cifre.");
  const { email, code } = parsed.data;

  const db = getDb();
  const [row] = await db
    .select()
    .from(loginCodes)
    .where(
      and(
        eq(loginCodes.businessId, business.id),
        eq(loginCodes.email, email),
        isNull(loginCodes.usedAt),
        gt(loginCodes.expiresAt, new Date()),
      ),
    )
    .orderBy(desc(loginCodes.createdAt))
    .limit(1);
  if (!row || row.attempts >= MAX_ATTEMPTS) return jsonError("Codice scaduto: chiedine uno nuovo.");

  if (!safeEqual(row.codeHash, hashCode(code))) {
    await db.update(loginCodes).set({ attempts: row.attempts + 1 }).where(eq(loginCodes.id, row.id));
    return jsonError("Codice non corretto.");
  }
  await db.update(loginCodes).set({ usedAt: new Date() }).where(eq(loginCodes.id, row.id));

  const card = await findCardByEmail(business.id, email);
  if (card) {
    return withCustomerSession(NextResponse.json({ ok: true, status: "signed-in" }), card.id, business.id);
  }
  return NextResponse.json({ ok: true, status: "signup", signupToken: await createSignupToken(email, business.id) });
}
