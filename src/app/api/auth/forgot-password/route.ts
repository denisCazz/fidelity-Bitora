import { after, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getClientIp, rateLimit } from "@/lib/anti-spam";
import { jsonError } from "@/lib/api";
import { createResetToken } from "@/lib/auth";
import { appUrl } from "@/lib/config";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { sendPasswordResetEmail } from "@/lib/email";

const schema = z.object({ email: z.string().trim().toLowerCase().max(255).pipe(z.email()) });
const HOUR = 60 * 60 * 1000;

/**
 * Password dimenticata: manda il link all'indirizzo, se ha un account. La risposta è
 * sempre la stessa, e l'invio avviene dopo, così non si scopre chi è registrato.
 */
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Inserisci un'email valida.");
  const { email } = parsed.data;
  if (!rateLimit(`forgot:${getClientIp(request)}`, 10, HOUR) || !rateLimit(`forgot:${email}`, 3, HOUR)) {
    return jsonError("Troppe richieste. Riprova tra un'ora.", 429);
  }
  after(async () => {
    const [user] = await getDb().select({ id: users.id, passwordHash: users.passwordHash }).from(users).where(eq(users.email, email));
    if (!user) return;
    // Il token sta dopo il #: non arriva ai server, ai log né alle statistiche.
    const url = `${appUrl()}/nuova-password#${await createResetToken(user.id, user.passwordHash)}`;
    await sendPasswordResetEmail({ to: email, url });
  });
  return NextResponse.json({ ok: true });
}
