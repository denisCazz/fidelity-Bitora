import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, requireStaffApi } from "@/lib/api";
import { ACTIVE_BUSINESS_COOKIE } from "@/lib/auth";
import { deleteBusiness } from "@/lib/business-delete";

/** Cancella il negozio e i dati dei suoi clienti (solo titolari, conferma con il nome). */
export async function POST(request: Request) {
  const { ctx, denied } = await requireStaffApi({ role: "owner" });
  if (denied) return denied;
  const parsed = z.object({ confirm: z.string().max(200) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success || parsed.data.confirm.trim() !== ctx.business.name.trim()) {
    return jsonError("Scrivi esattamente il nome del negozio per confermare.");
  }
  try {
    await deleteBusiness(ctx.business.id, `richiesta del titolare ${ctx.user.email}`);
  } catch (error) {
    console.error("[privacy] cancellazione negozio", error);
    return jsonError("Non è stato possibile chiudere l'abbonamento: riprova tra poco.", 502);
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(ACTIVE_BUSINESS_COOKIE);
  return response;
}
