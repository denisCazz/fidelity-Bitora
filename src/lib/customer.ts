import { NextResponse } from "next/server";
import { cookieOptions, createCustomerToken, customerCookie } from "@/lib/auth";
import { getBusinessBySlug } from "@/lib/business";
import { appUrl } from "@/lib/config";

/** Azienda pubblicata per le API dei clienti (le bozze non accettano iscrizioni). */
export async function publishedBusiness(slug: string) {
  const business = await getBusinessBySlug(slug);
  return business && business.status === "published" ? business : null;
}

export function walletDownloadUrl(cardId: string, authToken: string) {
  return `${appUrl()}/api/pass/${cardId}?t=${encodeURIComponent(authToken)}`;
}

export async function withCustomerSession(response: NextResponse, cardId: string, businessId: string) {
  response.cookies.set(customerCookie(businessId), await createCustomerToken(cardId, businessId), cookieOptions(365));
  return response;
}
