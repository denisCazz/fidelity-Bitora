import { NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/api";
import { cardRows } from "@/lib/card-rows";

/** Elenco clienti del negozio aperto nel pannello: ?q=…&offset=… */
export async function GET(request: Request) {
  const { ctx, denied } = await requireStaffApi();
  if (denied) return denied;
  const params = new URL(request.url).searchParams;
  const offset = Math.max(0, Math.trunc(Number(params.get("offset"))) || 0);
  return NextResponse.json(await cardRows(ctx.business.id, params.get("q") ?? "", offset));
}
