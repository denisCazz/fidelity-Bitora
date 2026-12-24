import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getClientIp, rateLimit } from "@/lib/anti-spam";
import { jsonError } from "@/lib/api";
import { checkPassword, createAppToken } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";

const schema = z.object({ email: z.string().trim().toLowerCase().max(255), password: z.string().max(200) });

/** Accesso dall'app Cassa: restituisce il token da tenere nel portachiavi del telefono. */
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Email o password non validi.");
  const { email, password } = parsed.data;
  // Stessi contatori dell'accesso dal sito: i tentativi si sommano.
  if (!rateLimit(`login:${getClientIp(request)}`, 20, 15 * 60 * 1000) || !rateLimit(`login:${email}`, 8, 15 * 60 * 1000)) {
    return jsonError("Troppi tentativi. Riprova tra qualche minuto.", 429);
  }
  const [user] = await getDb().select({ id: users.id, passwordHash: users.passwordHash }).from(users).where(eq(users.email, email));
  if (!user || !(await checkPassword(password, user.passwordHash))) return jsonError("Email o password non corretti.", 401);
  return NextResponse.json({ token: await createAppToken(user.id, user.passwordHash) });
}
