import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { jsonError, requireStaffApi } from "@/lib/api";
import { getDb } from "@/lib/db";
import { businesses } from "@/lib/db/schema";
import { businessLegalSchema, type BusinessLegal } from "@/lib/legal";
import { checkTaxId } from "@/lib/tax-check";
import { normalizeTaxId } from "@/lib/tax-id";

/** Dati legali del negozio come titolare del trattamento (solo titolari). */
export async function PUT(request: Request) {
  const { ctx, denied } = await requireStaffApi({ role: "owner" });
  if (denied) return denied;
  const parsed = businessLegalSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Compila ragione sociale, partita IVA, indirizzo ed email validi.");
  const saved = ctx.business.legal;
  const unchanged = saved && normalizeTaxId(saved.vatNumber) === normalizeTaxId(parsed.data.vatNumber);
  let legal: BusinessLegal = { ...parsed.data, taxCheck: saved?.taxCheck };
  // Numero nuovo, cambiato o ancora da confermare: si verifica.
  if (!unchanged || saved.taxCheck === undefined || saved.taxCheck === "pending") {
    const tax = await checkTaxId(parsed.data.vatNumber, [parsed.data.legalName, ctx.user.name]);
    if (tax.ok) legal = { ...parsed.data, vatNumber: tax.value, taxCheck: tax.check };
    // I negozi registrati prima della verifica possono continuare a salvare gli altri dati.
    else if (!unchanged || saved.taxCheck === "pending") return jsonError(tax.error);
  }
  await getDb().update(businesses).set({ legal }).where(eq(businesses.id, ctx.business.id));
  return NextResponse.json({ ok: true });
}
