import { NextResponse } from "next/server";
import { currentBusinessId } from "@/lib/auth";
import { getBusinessById } from "@/lib/business";

export function jsonError(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

/** Azienda collegata per le API del pannello, oppure la risposta 401 da restituire. */
export async function requireBusinessApi() {
  const id = await currentBusinessId();
  const business = id ? await getBusinessById(id) : null;
  if (!business) return { business: null, denied: jsonError("Non autorizzato", 401) } as const;
  return { business, denied: null } as const;
}
