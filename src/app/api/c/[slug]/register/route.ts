import { NextResponse } from "next/server";
import { z } from "zod";
import { containsLinks, getClientIp, hashIp } from "@/lib/anti-spam";
import { jsonError } from "@/lib/api";
import { newAuthToken, verifySignupToken } from "@/lib/auth";
import { appUrl } from "@/lib/config";
import { publishedBusiness, walletDownloadUrl, withCustomerSession } from "@/lib/customer";
import { getDb } from "@/lib/db";
import { loyaltyCards } from "@/lib/db/schema";
import { sendCardEmail } from "@/lib/email";
import { findCardByEmail } from "@/lib/loyalty";
import { normalizePhone, personNameSchema, phoneSchema } from "@/lib/validation";

const schema = z.object({
  signupToken: z.string().max(2000),
  firstName: personNameSchema,
  lastName: personNameSchema,
  phone: z.string().trim().max(32).optional().default(""),
  birthday: z.string().trim().max(10).optional().default(""),
  privacy: z.literal(true),
});

/** Ultimo passo: crea la tessera con i dati richiesti dall'azienda. */
export async function POST(request: Request, context: RouteContext<"/api/c/[slug]/register">) {
  const { slug } = await context.params;
  const business = await publishedBusiness(slug);
  if (!business) return jsonError("Tessera non disponibile", 404);

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Controlla i dati: nome e cognome sono obbligatori e serve il consenso.");
  const data = parsed.data;
  const email = await verifySignupToken(data.signupToken, business.id);
  if (!email) return jsonError("Sessione scaduta: richiedi un nuovo codice.", 401);
  if (containsLinks(data.firstName, data.lastName)) return jsonError("Link e codice HTML non sono ammessi.");

  const fields = business.design.signupFields;
  let phone = "";
  if (fields.phone !== "off" && data.phone) {
    if (!phoneSchema.safeParse(data.phone).success) return jsonError("Numero di telefono non valido.");
    phone = normalizePhone(data.phone);
  }
  if (fields.phone === "required" && !phone) return jsonError("Il telefono è obbligatorio.");

  let birthday: string | null = null;
  if (fields.birthday !== "off" && data.birthday) {
    const valid = /^\d{4}-\d{2}-\d{2}$/.test(data.birthday) && !Number.isNaN(Date.parse(data.birthday));
    if (!valid) return jsonError("Data di nascita non valida.");
    birthday = data.birthday;
  }
  if (fields.birthday === "required" && !birthday) return jsonError("La data di nascita è obbligatoria.");

  const existing = await findCardByEmail(business.id, email);
  if (existing) {
    return withCustomerSession(NextResponse.json({ ok: true }), existing.id, business.id);
  }

  const id = crypto.randomUUID();
  const authToken = newAuthToken();
  await getDb().insert(loyaltyCards).values({
    id,
    businessId: business.id,
    firstName: data.firstName,
    lastName: data.lastName,
    email,
    phone,
    birthday,
    authToken,
    ipHash: hashIp(getClientIp(request)),
  });

  sendCardEmail({
    to: email,
    firstName: data.firstName,
    businessName: business.name,
    cardUrl: `${appUrl()}/c/${business.slug}/tessera`,
    walletUrl: walletDownloadUrl(id, authToken),
  }).catch((error) => console.error("[email] tessera", error));

  return withCustomerSession(NextResponse.json({ ok: true }), id, business.id);
}
