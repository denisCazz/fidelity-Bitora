import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { jsonError, requireStaffApi } from "@/lib/api";
import { getDb } from "@/lib/db";
import { businesses } from "@/lib/db/schema";
import { businessLegalSchema } from "@/lib/legal";

/** Dati legali del negozio come titolare del trattamento (solo titolari). */
export async function PUT(request: Request) {
  const { ctx, denied } = await requireStaffApi({ role: "owner" });
  if (denied) return denied;
  const parsed = businessLegalSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Compila ragione sociale, partita IVA, indirizzo ed email validi.");
  await getDb().update(businesses).set({ legal: parsed.data }).where(eq(businesses.id, ctx.business.id));
  return NextResponse.json({ ok: true });
}
