import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getClientIp, rateLimit } from "@/lib/anti-spam";
import { jsonError } from "@/lib/api";
import { hashPassword, verifyResetToken } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { withUserSession } from "@/lib/staff";
import { findTokenUser } from "@/lib/user-session";

const schema = z.object({ token: z.string().max(1000), password: z.string().min(8).max(200) });
const EXPIRED = "Il link è scaduto o è già stato usato: chiedine uno nuovo.";

/** Nuova password dal link ricevuto via email. Gli accessi aperti con quella vecchia si chiudono. */
export async function POST(request: Request) {
  if (!rateLimit(`reset:${getClientIp(request)}`, 10, 15 * 60 * 1000)) return jsonError("Troppi tentativi. Riprova tra qualche minuto.", 429);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("La password deve avere almeno 8 caratteri.");
  const user = await findTokenUser(await verifyResetToken(parsed.data.token));
  if (!user) return jsonError(EXPIRED, 410);
  // La vecchia password nella condizione: due richieste insieme con lo stesso link, ne vale una.
  const [result] = await getDb()
    .update(users)
    .set({ passwordHash: await hashPassword(parsed.data.password) })
    .where(and(eq(users.id, user.id), eq(users.passwordHash, user.passwordHash)));
  if (result.affectedRows !== 1) return jsonError(EXPIRED, 410);
  return withUserSession(NextResponse.json({ ok: true }), user.id);
}
