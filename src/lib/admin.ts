import { notFound, redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/user-session";
import { getUser } from "@/lib/business";

/**
 * Amministratori della piattaforma: email in PLATFORM_ADMIN_EMAILS (separate da
 * virgola). Vedono tutti i negozi, i clienti, i pagamenti e gli utenti.
 */
export function isPlatformAdmin(email: string) {
  const list = (process.env.PLATFORM_ADMIN_EMAILS ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}

/** Per le pagine /admin: senza accesso → login; utente non admin → 404. */
export async function requireAdmin() {
  const id = await currentUserId();
  if (!id) redirect("/accedi?from=/admin");
  const user = await getUser(id);
  if (!user || !isPlatformAdmin(user.email)) notFound();
  return user;
}

export async function requireAdminApi() {
  const id = await currentUserId();
  const user = id ? await getUser(id) : null;
  if (!user || !isPlatformAdmin(user.email)) return { user: null, denied: NextResponse.json({ error: "Non autorizzato" }, { status: 403 }) } as const;
  return { user, denied: null } as const;
}
