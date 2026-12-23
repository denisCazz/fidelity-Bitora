import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { USER_COOKIE, passwordFingerprint, safeEqual, verifyUserToken, type PasswordBoundToken } from "@/lib/auth";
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
