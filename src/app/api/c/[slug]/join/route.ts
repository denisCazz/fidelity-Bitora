import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { jsonError } from "@/lib/api";
import { isBusinessActive } from "@/lib/billing";
import { newAuthToken } from "@/lib/auth";
import { appUrl } from "@/lib/config";
import { currentCustomer, publishedBusiness, walletDownloadUrl } from "@/lib/customer";
import { getDb } from "@/lib/db";
import { customers, loyaltyCards } from "@/lib/db/schema";
import { sendCardEmail } from "@/lib/email";
import { getCustomerCard } from "@/lib/loyalty";
import { cleanOptional } from "@/lib/profile";

const schema = z.object({
  phone: z.string().trim().max(32).optional().default(""),
  birthday: z.string().trim().max(10).optional().default(""),
  privacy: z.literal(true),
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
  if (!parsed.success) return jsonError("Serve il consenso al trattamento dei dati per questo negozio.");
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
    await getDb().insert(loyaltyCards).values({ id, businessId: business.id, customerId: customer.id, authToken });
  } catch (error) {
    // Doppio tocco: la tessera esiste già (vincolo unico negozio + cliente).
    const again = await getCustomerCard(customer.id, business.id);
    if (again) return NextResponse.json({ ok: true, cardId: again.id });
    throw error;
  }

  sendCardEmail({
    to: customer.email,
    firstName: customer.firstName,
    businessName: business.name,
    cardUrl: `${appUrl()}/tessere`,
    walletUrl: walletDownloadUrl(id, authToken),
  }).catch((error) => console.error("[email] tessera", error));

  return NextResponse.json({ ok: true, cardId: id });
}
