import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError } from "@/lib/api";
import { currentUserId } from "@/lib/user-session";
import { listMemberships } from "@/lib/business";
import { createBusinessFor, setActiveBusiness } from "@/lib/staff";

const schema = z.object({ name: z.string().trim().min(2).max(120) });
const MAX_OWNED = 20;

/** Un utente crea un altro negozio (es. seconda sede): ne diventa titolare. */
export async function POST(request: Request) {
  const userId = await currentUserId();
  if (!userId) return jsonError("Non autorizzato", 401);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Scrivi il nome del negozio");
  const owned = (await listMemberships(userId)).filter((item) => item.role === "owner");
  if (owned.length >= MAX_OWNED) return jsonError("Hai raggiunto il numero massimo di negozi");
  const businessId = await createBusinessFor(userId, parsed.data.name);
  return setActiveBusiness(NextResponse.json({ ok: true, businessId }), businessId);
}
