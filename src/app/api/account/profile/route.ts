import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { containsLinks } from "@/lib/anti-spam";
import { jsonError } from "@/lib/api";
import { currentCustomer } from "@/lib/customer";
import { getDb } from "@/lib/db";
import { customers } from "@/lib/db/schema";
import { touchCustomerCards } from "@/lib/loyalty";
import { cleanOptional, profileSchema } from "@/lib/profile";

/** Il cliente aggiorna il profilo: il nome cambia su tutte le sue tessere. */
export async function PUT(request: Request) {
  const customer = await currentCustomer();
  if (!customer) return jsonError("Accedi di nuovo", 401);
  const parsed = profileSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Controlla nome e cognome.");
  const data = parsed.data;
  if (containsLinks(data.firstName, data.lastName)) return jsonError("Link e codice HTML non sono ammessi.");
  const optional = cleanOptional(data);
  if ("error" in optional) return jsonError(optional.error ?? "Dati non validi");

  await getDb()
    .update(customers)
    .set({ firstName: data.firstName, lastName: data.lastName, phone: optional.phone, birthday: optional.birthday, updatedAt: new Date() })
    .where(eq(customers.id, customer.id));
  if (data.firstName !== customer.firstName || data.lastName !== customer.lastName) {
    touchCustomerCards(customer.id).catch((error) => console.error("[wallet] aggiornamento nome", error));
  }
  return NextResponse.json({ ok: true });
}
