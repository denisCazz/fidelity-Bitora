import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, requireStaffApi } from "@/lib/api";
import { isBusinessActive } from "@/lib/billing";
import { broadcastMessage } from "@/lib/loyalty";

const schema = z.object({ message: z.string().trim().min(3).max(200) });

export async function POST(request: Request) {
  const { ctx, denied } = await requireStaffApi({ role: "owner" });
  if (denied) return denied;
  const business = ctx.business;
  if (!isBusinessActive(business)) return jsonError("Abbonamento scaduto: rinnovalo per inviare messaggi.", 402);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Scrivi un messaggio tra 3 e 200 caratteri");
  const result = await broadcastMessage(business.id, parsed.data.message);
  return NextResponse.json({ ok: true, pushed: result.pushed, recipients: result.recipients });
}
