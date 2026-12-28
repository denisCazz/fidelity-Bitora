import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { CUSTOMER_COOKIE, cookieOptions, createCustomerToken, currentCustomerId } from "@/lib/auth";
import { getBusinessBySlug } from "@/lib/business";
import { appUrl } from "@/lib/config";
import { getDb } from "@/lib/db";
import { customers } from "@/lib/db/schema";

/** Negozio pubblicato (le bozze non accettano iscrizioni). */
export async function publishedBusiness(slug: string) {
  const business = await getBusinessBySlug(slug);
  return business && business.status === "published" ? business : null;
}

export async function getCustomer(id: string) {
  const [customer] = await getDb().select().from(customers).where(eq(customers.id, id));
  return customer ?? null;
}

export async function getCustomerByEmail(email: string) {
  const [customer] = await getDb().select().from(customers).where(eq(customers.email, email));
  return customer ?? null;
}

/** Cliente collegato, o null. */
export async function currentCustomer() {
  const id = await currentCustomerId();
  return id ? getCustomer(id) : null;
}

export function walletDownloadUrl(cardId: string, authToken: string) {
  return `${appUrl()}/api/pass/${cardId}?t=${encodeURIComponent(authToken)}`;
}

/** Prepara la tessera su Google Wallet e porta alla pagina per salvarla. */
export function googleSaveUrl(cardId: string, authToken: string) {
  return `${appUrl()}/api/google-wallet/save/${cardId}?t=${encodeURIComponent(authToken)}`;
}

export async function withCustomerSession(response: NextResponse, customerId: string) {
  response.cookies.set(CUSTOMER_COOKIE, await createCustomerToken(customerId), cookieOptions(365));
  return response;
}

export function validBirthday(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value);
  return !Number.isNaN(time) && time < Date.now() && time > Date.parse("1900-01-01");
}
