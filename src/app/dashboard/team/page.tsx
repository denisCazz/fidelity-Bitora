import type { Metadata } from "next";
import { and, asc, eq, gt, isNull } from "drizzle-orm";
import { TeamManager } from "@/components/team-manager";
import { getDb } from "@/lib/db";
import { businessInvites, businessMembers, users } from "@/lib/db/schema";
import { requireStaff } from "@/lib/session";

export const metadata: Metadata = { title: "Staff" };
export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const { business, user } = await requireStaff({ owner: true });
  const db = getDb();
  const [members, invites] = await Promise.all([
    db
      .select({ userId: users.id, name: users.name, email: users.email, role: businessMembers.role })
      .from(businessMembers)
      .innerJoin(users, eq(users.id, businessMembers.userId))
      .where(eq(businessMembers.businessId, business.id))
      .orderBy(asc(users.name)),
    db
      .select({ id: businessInvites.id, email: businessInvites.email, role: businessInvites.role, expiresAt: businessInvites.expiresAt })
      .from(businessInvites)
      .where(
        and(
          eq(businessInvites.businessId, business.id),
          isNull(businessInvites.acceptedAt),
          gt(businessInvites.expiresAt, new Date()),
        ),
      ),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Staff di {business.name}</h1>
        <p className="mt-1 text-muted">Chi può accedere al pannello di questo negozio. Ognuno usa il proprio account.</p>
      </div>
      <TeamManager
        members={members.map((member) => ({ ...member, isMe: member.userId === user.id }))}
        invites={invites.map((item) => ({ ...item, expiresAt: item.expiresAt.toISOString() }))}
      />
    </div>
  );
}
