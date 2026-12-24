import { eq } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { USER_COOKIE, passwordFingerprint, safeEqual, verifyAppToken, verifyUserToken, type PasswordBoundToken } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";

/** L'utente del token, solo se esiste e non ha cambiato password da quando il token è stato creato. */
export async function findTokenUser(token: PasswordBoundToken | null) {
  if (!token) return null;
  const [user] = await getDb()
    .select({ id: users.id, email: users.email, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, token.userId));
  return user && safeEqual(passwordFingerprint(user.passwordHash), token.fingerprint) ? user : null;
}

export async function currentUserId() {
  const token = await verifyUserToken((await cookies()).get(USER_COOKIE)?.value);
  return (await findTokenUser(token))?.id ?? null;
}

/** Utente dell'app (Authorization: Bearer). Separato dal cookie: apre solo la cassa, non l'admin né le impostazioni. */
export async function appUserId() {
  const header = (await headers()).get("authorization");
  if (!header?.startsWith("Bearer ")) return null;
  return (await findTokenUser(await verifyAppToken(header.slice(7))))?.id ?? null;
}
