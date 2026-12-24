import { and, asc, eq } from "drizzle-orm";
import { activeBusinessCookie } from "@/lib/auth";
import { appUserId, currentUserId } from "@/lib/user-session";
import { normalizeDesign, type CardDesign } from "@/lib/card-design";
import { getDb } from "@/lib/db";
import { businesses, businessMembers, users, type Business, type Role } from "@/lib/db/schema";

/** Azienda senza il logo binario (pesante): il logo si serve da /api/logo/<id>. */
export type BusinessInfo = Omit<Business, "logo" | "design"> & { design: CardDesign; hasLogo: boolean };

const columns = {
  id: businesses.id,
  slug: businesses.slug,
  name: businesses.name,
  status: businesses.status,
  publishedAt: businesses.publishedAt,
  design: businesses.design,
  logoMime: businesses.logoMime,
  news: businesses.news,
  newsAt: businesses.newsAt,
  subscriptionStatus: businesses.subscriptionStatus,
  trialEndsAt: businesses.trialEndsAt,
  currentPeriodEnd: businesses.currentPeriodEnd,
  stripeCustomerId: businesses.stripeCustomerId,
  stripeSubscriptionId: businesses.stripeSubscriptionId,
  cancelAtPeriodEnd: businesses.cancelAtPeriodEnd,
  priceLockedCents: businesses.priceLockedCents,
  planAmount: businesses.planAmount,
  planInterval: businesses.planInterval,
  legal: businesses.legal,
  createdAt: businesses.createdAt,
  updatedAt: businesses.updatedAt,
};

function toInfo(row: Omit<BusinessInfo, "hasLogo" | "design"> & { design: unknown }): BusinessInfo {
  return { ...row, design: normalizeDesign(row.design, row.name), hasLogo: Boolean(row.logoMime) };
}

export async function getBusinessById(id: string) {
  const [row] = await getDb().select(columns).from(businesses).where(eq(businesses.id, id));
  return row ? toInfo(row) : null;
}

export async function getBusinessBySlug(slug: string) {
  const [row] = await getDb().select(columns).from(businesses).where(eq(businesses.slug, slug.toLowerCase()));
  return row ? toInfo(row) : null;
}

export async function getBusinessLogo(id: string) {
  const [row] = await getDb()
    .select({ logo: businesses.logo, logoMime: businesses.logoMime, updatedAt: businesses.updatedAt })
    .from(businesses)
    .where(eq(businesses.id, id));
  return row?.logo && row.logoMime ? { data: row.logo, mime: row.logoMime, updatedAt: row.updatedAt } : null;
}

export function slugify(value: string) {
  return (
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "negozio"
  );
}

const RESERVED = new Set(["admin", "api", "dashboard", "accedi", "registrati", "bitora", "tessere", "invito", "negozi", "carmagnola", "privacy", "termini", "cookie", "dpa", "attivita"]);

/** Slug libero partendo dal nome: "bar-roma", "bar-roma-2", … */
export async function uniqueSlug(name: string) {
  const base = slugify(name);
  for (let n = 1; n < 200; n += 1) {
    const candidate = n === 1 && !RESERVED.has(base) ? base : `${base}-${n}`;
    const [taken] = await getDb().select({ id: businesses.id }).from(businesses).where(eq(businesses.slug, candidate));
    if (!taken) return candidate;
  }
  return `${base}-${crypto.randomUUID().slice(0, 6)}`;
}

export function publicCardUrl(base: string, slug: string) {
  return `${base}/c/${slug}`;
}

// --- Membri e permessi -------------------------------------------------------

export type Membership = { businessId: string; name: string; slug: string; role: Role };

export async function getUser(userId: string) {
  const [user] = await getDb()
    .select({ id: users.id, email: users.email, name: users.name, termsVersion: users.termsVersion })
    .from(users)
    .where(eq(users.id, userId));
  return user ?? null;
}

/** Utente collegato, solo se esiste ancora (il cookie può sopravvivere alla cancellazione). */
export async function currentUser() {
  const id = await currentUserId();
  return id ? getUser(id) : null;
}

/** Negozi che l'utente può gestire, in ordine di nome. */
export async function listMemberships(userId: string): Promise<Membership[]> {
  return getDb()
    .select({ businessId: businesses.id, name: businesses.name, slug: businesses.slug, role: businessMembers.role })
    .from(businessMembers)
    .innerJoin(businesses, eq(businesses.id, businessMembers.businessId))
    .where(eq(businessMembers.userId, userId))
    .orderBy(asc(businesses.name));
}

export async function getRole(userId: string, businessId: string): Promise<Role | null> {
  const [row] = await getDb()
    .select({ role: businessMembers.role })
    .from(businessMembers)
    .where(and(eq(businessMembers.userId, userId), eq(businessMembers.businessId, businessId)));
  return row?.role ?? null;
}

export type StaffContext = {
  user: NonNullable<Awaited<ReturnType<typeof getUser>>>;
  business: BusinessInfo;
  role: Role;
  memberships: Membership[];
};

/**
 * Utente collegato e negozio su cui sta lavorando. Il negozio attivo arriva dal
 * cookie ma vale solo se l'utente ne è membro; altrimenti si usa il primo.
 * `businessId` forza un negozio specifico (es. QR di una tessera di un altro negozio dell'utente).
 */
export async function resolveStaffContext(businessId?: string, options: { app?: boolean } = {}) {
  const userId = (await currentUserId()) ?? (options.app ? await appUserId() : null);
  const user = userId ? await getUser(userId) : null;
  if (!user) return { status: "anonymous" as const };
  const memberships = await listMemberships(user.id);
  const wanted = businessId ?? (await activeBusinessCookie());
  const membership = memberships.find((item) => item.businessId === wanted) ?? (businessId ? undefined : memberships[0]);
  if (!membership) {
    return { status: businessId ? ("forbidden" as const) : ("no-business" as const), user, memberships };
  }
  const business = await getBusinessById(membership.businessId);
  if (!business) return { status: "no-business" as const, user, memberships };
  return { status: "ok" as const, context: { user, business, role: membership.role, memberships } satisfies StaffContext };
}
