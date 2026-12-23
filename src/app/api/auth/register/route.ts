import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getClientIp, rateLimit, verifyFormToken, verifyTurnstile } from "@/lib/anti-spam";
import { jsonError } from "@/lib/api";
import { hashPassword } from "@/lib/auth";
import { LEGAL_VERSION } from "@/lib/legal";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { createBusinessFor, withUserSession } from "@/lib/staff";
import { checkTaxId } from "@/lib/tax-check";

const schema = z.object({
  businessName: z.string().trim().min(2).max(120),
  taxId: z.string().trim().min(1).max(32),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().max(255).pipe(z.email()),
  password: z.string().min(8).max(200),
  acceptTerms: z.literal(true),
  website: z.string().optional().default(""),
  formToken: z.string().max(200),
  captchaToken: z.string().max(4000).optional().default(""),
});

/** Nuovo titolare: crea l'utente e il primo negozio (in bozza), poi apre il pannello. */
export async function POST(request: Request) {
  const ip = getClientIp(request);
  if (!rateLimit(`register:${ip}`, 5, 60 * 60 * 1000)) return jsonError("Troppi tentativi. Riprova più tardi.", 429);

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(
      "Controlla i dati: nome attività, partita IVA o codice fiscale, nome e cognome, email valida, password di almeno 8 caratteri e accettazione dei termini.",
    );
  }
  const data = parsed.data;
  if (data.website.trim() !== "") return jsonError("Richiesta non valida.");
  const token = verifyFormToken(data.formToken);
  if (!token.ok) return jsonError(token.reason === "expired" ? "Pagina scaduta: ricaricala." : "Verifica non riuscita: riprova tra qualche secondo.");
  const captcha = await verifyTurnstile(data.captchaToken, ip, "register");
  if (!captcha.ok) return jsonError("Verifica anti-bot non superata.");

  const db = getDb();
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, data.email));
  if (existing) return jsonError("Esiste già un account con questa email: accedi e crea il negozio dal pannello.", 409);

  const tax = await checkTaxId(data.taxId, [data.name]);
  if (!tax.ok) return jsonError(tax.error);

  const userId = crypto.randomUUID();
  await db.insert(users).values({
    id: userId,
    email: data.email,
    name: data.name,
    passwordHash: await hashPassword(data.password),
    termsAcceptedAt: new Date(),
    termsVersion: LEGAL_VERSION,
  });
  const businessId = await createBusinessFor(userId, data.businessName, {
    // Email vuota apposta: il titolare ricontrolla e conferma i dati prima che diventino pubblici.
    legalName: tax.name,
    vatNumber: tax.value,
    address: tax.address,
    email: "",
    taxCheck: tax.check,
  });
  return withUserSession(NextResponse.json({ ok: true }), userId, businessId);
}
