import { after, NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, requireStaffApi } from "@/lib/api";
import { isBusinessActive } from "@/lib/billing";
import { deliverNews, saveNews } from "@/lib/loyalty";

const schema = z.object({ message: z.string().trim().min(3).max(200) });

export async function POST(request: Request) {
  const { ctx, denied } = await requireStaffApi({ role: "owner" });
  if (denied) return denied;
  const business = ctx.business;
  if (!isBusinessActive(business)) return jsonError("Abbonamento scaduto: rinnovalo per inviare messaggi.", 402);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Scrivi un messaggio tra 3 e 200 caratteri");
  const { recipients, repeated } = await saveNews(business.id, parsed.data.message);
  if (!repeated) after(() => deliverNews(business.id).catch((error) => console.error("[messaggio] consegna", error)));
  return NextResponse.json({ ok: true, recipients, repeated });
}
