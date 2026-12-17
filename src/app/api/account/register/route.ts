import { NextResponse } from "next/server";
import { z } from "zod";
import { containsLinks, getClientIp, hashIp } from "@/lib/anti-spam";
import { jsonError } from "@/lib/api";
import { verifySignupToken } from "@/lib/auth";
import { getCustomerByEmail, withCustomerSession } from "@/lib/customer";
import { getDb } from "@/lib/db";
import { customers } from "@/lib/db/schema";
import { cleanOptional, profileSchema } from "@/lib/profile";

const schema = profileSchema.extend({ signupToken: z.string().max(2000) });

/** Crea l'account cliente Bitora (uno per email, valido per tutti i negozi). */
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Controlla i dati: nome e cognome sono obbligatori.");
  const data = parsed.data;
  const email = await verifySignupToken(data.signupToken);
  if (!email) return jsonError("Sessione scaduta: richiedi un nuovo codice.", 401);
  if (containsLinks(data.firstName, data.lastName)) return jsonError("Link e codice HTML non sono ammessi.");
  const optional = cleanOptional(data);
  if ("error" in optional) return jsonError(optional.error ?? "Dati non validi");

  const existing = await getCustomerByEmail(email);
  if (existing) return withCustomerSession(NextResponse.json({ ok: true }), existing.id);

  const id = crypto.randomUUID();
  await getDb().insert(customers).values({
    id,
    email,
    firstName: data.firstName,
    lastName: data.lastName,
    phone: optional.phone,
    birthday: optional.birthday,
    ipHash: hashIp(getClientIp(request)),
  });
  return withCustomerSession(NextResponse.json({ ok: true }), id);
}
