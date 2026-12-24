import { NextResponse } from "next/server";
import { resolveStaffContext, type StaffContext } from "@/lib/business";
import type { Role } from "@/lib/db/schema";

export function jsonError(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

/**
 * Contesto per le API del pannello: utente collegato, negozio attivo e ruolo.
 * Con `role: "owner"` lo staff riceve 403. Con `app` vale anche l'accesso dall'app Cassa.
 */
export async function requireStaffApi(options: { role?: Role; businessId?: string; app?: boolean } = {}) {
  const result = await resolveStaffContext(options.businessId, { app: options.app });
  if (result.status === "anonymous") return { ctx: null, denied: jsonError("Non autorizzato", 401) } as const;
  if (result.status !== "ok") return { ctx: null, denied: jsonError("Non hai accesso a questo negozio", 403) } as const;
  if (options.role === "owner" && result.context.role !== "owner") {
    return { ctx: null, denied: jsonError("Solo il titolare può farlo", 403) } as const;
  }
  return { ctx: result.context as StaffContext, denied: null } as const;
}
