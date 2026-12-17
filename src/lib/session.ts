import { redirect } from "next/navigation";
import { currentBusinessId } from "@/lib/auth";
import { getBusinessById } from "@/lib/business";

/** Azienda collegata per le pagine del pannello: altrimenti alla pagina di accesso. */
export async function requireBusiness() {
  const id = await currentBusinessId();
  const business = id ? await getBusinessById(id) : null;
  if (!business) redirect("/accedi");
  return business;
}
