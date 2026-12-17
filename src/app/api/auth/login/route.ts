import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getClientIp, rateLimit } from "@/lib/anti-spam";
import { jsonError } from "@/lib/api";
import { BUSINESS_COOKIE, checkPassword, cookieOptions, createBusinessToken } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { businesses } from "@/lib/db/schema";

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

  const [business] = await getDb()
    .select({ id: businesses.id, passwordHash: businesses.passwordHash })
    .from(businesses)
    .where(eq(businesses.email, email));
  if (!business || !(await checkPassword(password, business.passwordHash))) {
    return jsonError("Email o password non corretti.", 401);
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(BUSINESS_COOKIE, await createBusinessToken(business.id), cookieOptions(30));
  return response;
}
