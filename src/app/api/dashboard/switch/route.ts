import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, requireStaffApi } from "@/lib/api";
import { setActiveBusiness } from "@/lib/staff";

const schema = z.object({ businessId: z.string().min(1).max(64) });

/** Cambia il negozio su cui si lavora (solo tra quelli di cui si è membri). */
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Negozio non valido");
  const { denied } = await requireStaffApi({ businessId: parsed.data.businessId });
  if (denied) return denied;
  return setActiveBusiness(NextResponse.json({ ok: true }), parsed.data.businessId);
}
