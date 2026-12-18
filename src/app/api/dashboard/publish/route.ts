import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { jsonError, requireStaffApi } from "@/lib/api";
import { getDb } from "@/lib/db";
import { businesses } from "@/lib/db/schema";
import { isLegalComplete } from "@/lib/legal";

const schema = z.object({ published: z.boolean() });

/**
 * Pubblica (o rimette in bozza) la tessera. Da pubblicata la pagina /c/<slug>
 * accetta iscrizioni e il poster con il QR è disponibile.
 */
export async function POST(request: Request) {
  const { ctx, denied } = await requireStaffApi({ role: "owner" });
  if (denied) return denied;
  const business = ctx.business;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Richiesta non valida");
  const published = parsed.data.published;
  if (published && !isLegalComplete(business.legal)) {
    return jsonError("Prima di pubblicare compila i dati legali del negozio (servono per l'informativa privacy ai clienti).");
  }
  await getDb()
    .update(businesses)
    .set({
      status: published ? "published" : "draft",
      publishedAt: published ? (business.publishedAt ?? new Date()) : business.publishedAt,
    })
    .where(eq(businesses.id, business.id));
  return NextResponse.json({ ok: true, status: published ? "published" : "draft" });
}
