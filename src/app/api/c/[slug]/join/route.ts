import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { jsonError } from "@/lib/api";
import { isBusinessActive } from "@/lib/billing";
import { newAuthToken } from "@/lib/auth";
import { appUrl } from "@/lib/config";
import { currentCustomer, googleSaveUrl, publishedBusiness, walletDownloadUrl } from "@/lib/customer";
import { getDb } from "@/lib/db";
import { customers, loyaltyCards } from "@/lib/db/schema";
import { sendCardEmail } from "@/lib/email";
import { getBusinessBySlug } from "@/lib/business";
import { getCustomerCard, touchCards } from "@/lib/loyalty";
import { cardOfCustomer, deleteCards } from "@/lib/privacy-ops";
import { cleanOptional } from "@/lib/profile";
import { getGoogleWalletConfig } from "@/lib/google-wallet";
import { getWalletConfig } from "@/lib/wallet/config";

const schema = z.object({
  phone: z.string().trim().max(32).optional().default(""),
  birthday: z.string().trim().max(10).optional().default(""),
  privacy: z.literal(true),
  /** Consenso facoltativo a novità e promozioni del negozio. */
  marketing: z.boolean().optional().default(false),
});

/**
 * Il cliente collegato aggiunge la tessera di questo negozio. Se il negozio chiede
 * dati che il profilo non ha ancora (telefono, data di nascita), arrivano qui e
 * vengono salvati nel profilo.
 */
export async function POST(request: Request, context: RouteContext<"/api/c/[slug]/join">) {
  const { slug } = await context.params;
  const business = await publishedBusiness(slug);
  if (!business) return jsonError("Tessera non disponibile", 404);
  if (!isBusinessActive(business)) return jsonError("Le iscrizioni a questa tessera sono momentaneamente sospese.", 403);
  const customer = await currentCustomer();
  if (!customer) return jsonError("Accedi per aggiungere la tessera", 401);

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Conferma di aver letto l'informativa privacy del negozio.");
  const optional = cleanOptional(parsed.data);
  if ("error" in optional) return jsonError(optional.error ?? "Dati non validi");

  const phone = customer.phone || optional.phone;
  const birthday = customer.birthday || optional.birthday;
  const fields = business.design.signupFields;
  if (fields.phone === "required" && !phone) return jsonError("Questo negozio chiede il numero di telefono.");
  if (fields.birthday === "required" && !birthday) return jsonError("Questo negozio chiede la data di nascita.");
  if (phone !== customer.phone || birthday !== customer.birthday) {
    await getDb().update(customers).set({ phone, birthday, updatedAt: new Date() }).where(eq(customers.id, customer.id));
  }

  const existing = await getCustomerCard(customer.id, business.id);
  if (existing) return NextResponse.json({ ok: true, cardId: existing.id });

  const id = crypto.randomUUID();
  const authToken = newAuthToken();
  try {
    await getDb().insert(loyaltyCards).values({
      id,
      businessId: business.id,
      customerId: customer.id,
      authToken,
      marketingConsentAt: parsed.data.marketing ? new Date() : null,
    });
  } catch (error) {
    // Doppio tocco: la tessera esiste già (vincolo unico negozio + cliente).
    const again = await getCustomerCard(customer.id, business.id);
    if (again) return NextResponse.json({ ok: true, cardId: again.id });
    throw error;
  }

  const google = getGoogleWalletConfig();
  sendCardEmail({
    to: customer.email,
    firstName: customer.firstName,
    businessName: business.name,
    cardUrl: `${appUrl()}/tessere`,
    appleUrl: getWalletConfig().configured ? walletDownloadUrl(id, authToken) : null,
    googleUrl: google.configured && google.public ? googleSaveUrl(id, authToken) : null,
  }).catch((error) => console.error("[email] tessera", error));

  return NextResponse.json({ ok: true, cardId: id });
}

/** Consenso alle novità del negozio: dare o revocare in qualsiasi momento. */
export async function PATCH(request: Request, context: RouteContext<"/api/c/[slug]/join">) {
  const { slug } = await context.params;
  const business = await getBusinessBySlug(slug);
  const customer = await currentCustomer();
  if (!business || !customer) return jsonError("Accedi di nuovo", 401);
  const parsed = z.object({ marketing: z.boolean() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Richiesta non valida");
  const card = await cardOfCustomer(customer.id, business.id);
  if (!card) return jsonError("Tessera non trovata", 404);
  await getDb()
    .update(loyaltyCards)
    .set({ marketingConsentAt: parsed.data.marketing ? new Date() : null })
    .where(eq(loyaltyCards.id, card.id));
  await touchCards([card.id]);
  return NextResponse.json({ ok: true });
}

/** Esci dal negozio: la tessera e i suoi dati vengono eliminati. */
export async function DELETE(_request: Request, context: RouteContext<"/api/c/[slug]/join">) {
  const { slug } = await context.params;
  const business = await getBusinessBySlug(slug);
  const customer = await currentCustomer();
  if (!business || !customer) return jsonError("Accedi di nuovo", 401);
  const card = await cardOfCustomer(customer.id, business.id);
  if (card) await deleteCards([card.id]);
  return NextResponse.json({ ok: true });
}
