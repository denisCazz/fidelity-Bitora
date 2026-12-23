import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { jsonError } from "@/lib/api";
import { currentUserId } from "@/lib/user-session";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { LEGAL_VERSION } from "@/lib/legal";

/** Accettazione della versione corrente di Termini e DPA (utenti registrati prima o dopo un aggiornamento). */
export async function POST() {
  const userId = await currentUserId();
  if (!userId) return jsonError("Non autorizzato", 401);
  await getDb().update(users).set({ termsAcceptedAt: new Date(), termsVersion: LEGAL_VERSION }).where(eq(users.id, userId));
  return NextResponse.json({ ok: true });
}
