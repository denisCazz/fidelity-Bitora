import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getClientIp, rateLimit } from "@/lib/anti-spam";
import { jsonError } from "@/lib/api";
import { checkPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { withUserSession } from "@/lib/staff";

const schema = z.object({
  email: z.string().trim().toLowerCase().max(255),
  password: z.string().max(200),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Email o password non validi.");
  const { email, password } = parsed.data;
  if (!rateLimit(`login:${ip}`, 20, 15 * 60 * 1000) || !rateLimit(`login:${email}`, 8, 15 * 60 * 1000)) {
    return jsonError("Troppi tentativi. Riprova tra qualche minuto.", 429);
  }
  const [user] = await getDb().select({ id: users.id, passwordHash: users.passwordHash }).from(users).where(eq(users.email, email));
  if (!user || !(await checkPassword(password, user.passwordHash))) return jsonError("Email o password non corretti.", 401);
  return withUserSession(NextResponse.json({ ok: true }), user.id);
}
