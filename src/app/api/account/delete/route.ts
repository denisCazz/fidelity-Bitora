import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError } from "@/lib/api";
import { CUSTOMER_COOKIE, currentCustomerId } from "@/lib/auth";
import { deleteCustomer } from "@/lib/privacy-ops";

/** Cancella il mio account e tutte le mie tessere (art. 17 GDPR). */
export async function POST(request: Request) {
  const id = await currentCustomerId();
  if (!id) return jsonError("Accedi di nuovo", 401);
  const parsed = z.object({ confirm: z.literal("ELIMINA") }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Scrivi ELIMINA per confermare.");
  await deleteCustomer(id);
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(CUSTOMER_COOKIE);
  return response;
}
