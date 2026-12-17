import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getClientIp, rateLimit, verifyFormToken, verifyTurnstile } from "@/lib/anti-spam";
import { jsonError } from "@/lib/api";
import { BUSINESS_COOKIE, cookieOptions, createBusinessToken, hashPassword } from "@/lib/auth";
import { uniqueSlug } from "@/lib/business";
import { defaultDesign } from "@/lib/card-design";
import { getDb } from "@/lib/db";
import { businesses } from "@/lib/db/schema";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().max(255).pipe(z.email()),
  password: z.string().min(8).max(200),
  website: z.string().optional().default(""),
  formToken: z.string().max(200),
  captchaToken: z.string().max(4000).optional().default(""),
});

/** Nuova azienda: crea l'account e la tessera in bozza, poi apre il pannello. */
export async function POST(request: Request) {
  const ip = getClientIp(request);
  if (!rateLimit(`register:${ip}`, 5, 60 * 60 * 1000)) return jsonError("Troppi tentativi. Riprova più tardi.", 429);

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return jsonError("Controlla i dati: nome attività, email valida e password di almeno 8 caratteri.");
  }
  const data = parsed.data;
  if (data.website.trim() !== "") return jsonError("Richiesta non valida.");
  const token = verifyFormToken(data.formToken);
  if (!token.ok) return jsonError(token.reason === "expired" ? "Pagina scaduta: ricaricala." : "Verifica non riuscita: ricarica la pagina.");
  const captcha = await verifyTurnstile(data.captchaToken, ip, "register");
  if (!captcha.ok) return jsonError("Verifica anti-bot non superata.");

  const db = getDb();
  const [existing] = await db.select({ id: businesses.id }).from(businesses).where(eq(businesses.email, data.email));
  if (existing) return jsonError("Esiste già un account con questa email: accedi.", 409);

  const id = crypto.randomUUID();
  await db.insert(businesses).values({
    id,
    slug: await uniqueSlug(data.name),
    name: data.name,
    email: data.email,
    passwordHash: await hashPassword(data.password),
    design: defaultDesign(data.name),
  });

  const response = NextResponse.json({ ok: true });
  response.cookies.set(BUSINESS_COOKIE, await createBusinessToken(id), cookieOptions(30));
  return response;
}
