import { NextResponse } from "next/server";
import { and, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { getClientIp, isDisposableEmail, rateLimit, verifyFormToken, verifyTurnstile } from "@/lib/anti-spam";
import { jsonError } from "@/lib/api";
import { hashSecret, newLoginCode } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { loginCodes } from "@/lib/db/schema";
import { sendLoginCodeEmail } from "@/lib/email";
import { addMinutes } from "@/lib/time";

const CODE_TTL_MINUTES = 10;

const schema = z.object({
  email: z.string().trim().toLowerCase().max(255).pipe(z.email()),
  website: z.string().optional().default(""),
  formToken: z.string().max(200),
  captchaToken: z.string().max(4000).optional().default(""),
  /** Negozio da cui arriva il cliente: solo per l'intestazione dell'email. */
  businessName: z.string().trim().max(120).optional().default(""),
});

/** Primo passo dell'accesso cliente (valido per tutti i negozi): codice di 6 cifre via email. */
export async function POST(request: Request) {
  const ip = getClientIp(request);
  if (!rateLimit(`code:${ip}`, 8, 15 * 60 * 1000)) return jsonError("Troppi tentativi. Riprova tra qualche minuto.", 429);

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Inserisci un indirizzo email valido.");
  const data = parsed.data;
  if (data.website.trim() !== "") return NextResponse.json({ ok: true });
  const token = verifyFormToken(data.formToken);
  if (!token.ok) {
    return jsonError(token.reason === "expired" ? "Pagina scaduta: ricaricala e riprova." : "Verifica non riuscita. Riprova tra qualche secondo.");
  }
  const captcha = await verifyTurnstile(data.captchaToken, ip, "customer-code");
  if (!captcha.ok) return jsonError("Verifica anti-bot non superata. Ricarica la pagina e riprova.");
  if (isDisposableEmail(data.email)) return jsonError("Usa un indirizzo email personale, non temporaneo.");

  const db = getDb();
  const recent = await db
    .select({ id: loginCodes.id })
    .from(loginCodes)
    .where(and(eq(loginCodes.email, data.email), gt(loginCodes.createdAt, addMinutes(new Date(), -15))));
  if (recent.length >= 3) return jsonError("Ti abbiamo già mandato dei codici: controlla la posta (anche lo spam).", 429);

  const code = newLoginCode();
  await db.insert(loginCodes).values({
    id: crypto.randomUUID(),
    email: data.email,
    codeHash: hashSecret(code),
    expiresAt: addMinutes(new Date(), CODE_TTL_MINUTES),
  });
  await sendLoginCodeEmail({ to: data.email, code, businessName: data.businessName || "Le tue tessere fedeltà" });
  return NextResponse.json({ ok: true });
}
