import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { jsonError, requireStaffApi } from "@/lib/api";
import { hashSecret, newAuthToken } from "@/lib/auth";
import { appUrl } from "@/lib/config";
import { getDb } from "@/lib/db";
import { businessInvites, businessMembers, users } from "@/lib/db/schema";
import { sendInviteEmail } from "@/lib/email";
import { addMinutes } from "@/lib/time";

const role = z.enum(["owner", "staff"]);

/**
 * Staff del negozio (solo titolari). Un utente già registrato viene aggiunto subito;
 * altrimenti riceve un invito via email per creare l'account.
 */
export async function POST(request: Request) {
  const { ctx, denied } = await requireStaffApi({ role: "owner" });
  if (denied) return denied;
  const parsed = z
    .object({ email: z.string().trim().toLowerCase().max(255).pipe(z.email()), role })
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Inserisci un'email valida");
  const { email } = parsed.data;
  const db = getDb();

  const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (user) {
    const [member] = await db
      .select()
      .from(businessMembers)
      .where(and(eq(businessMembers.businessId, ctx.business.id), eq(businessMembers.userId, user.id)));
    if (member) return jsonError("Questa persona fa già parte del negozio");
    await db.insert(businessMembers).values({ businessId: ctx.business.id, userId: user.id, role: parsed.data.role });
    return NextResponse.json({ ok: true, status: "added" });
  }

  const token = newAuthToken();
  await db.insert(businessInvites).values({
    id: crypto.randomUUID(),
    businessId: ctx.business.id,
    email,
    role: parsed.data.role,
    tokenHash: hashSecret(token),
    invitedBy: ctx.user.id,
    expiresAt: addMinutes(new Date(), 7 * 24 * 60),
  });
  const url = `${appUrl()}/invito/${token}`;
  const sent = await sendInviteEmail({
    to: email,
    businessName: ctx.business.name,
    inviterName: ctx.user.name,
    role: parsed.data.role,
    url,
  });
  // Senza email configurata il titolare può girare il link a mano.
  return NextResponse.json({ ok: true, status: "invited", emailed: sent.sent, url: sent.sent ? undefined : url });
}

async function ownersCount(businessId: string) {
  const rows = await getDb()
    .select({ userId: businessMembers.userId })
    .from(businessMembers)
    .where(and(eq(businessMembers.businessId, businessId), eq(businessMembers.role, "owner")));
  return rows.length;
}

/** Cambia ruolo. Il negozio deve sempre avere almeno un titolare. */
export async function PATCH(request: Request) {
  const { ctx, denied } = await requireStaffApi({ role: "owner" });
  if (denied) return denied;
  const parsed = z.object({ userId: z.string().max(64), role }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Richiesta non valida");
  const where = and(eq(businessMembers.businessId, ctx.business.id), eq(businessMembers.userId, parsed.data.userId));
  const [member] = await getDb().select().from(businessMembers).where(where);
  if (!member) return jsonError("Persona non trovata", 404);
  if (member.role === "owner" && parsed.data.role === "staff" && (await ownersCount(ctx.business.id)) <= 1) {
    return jsonError("Serve almeno un titolare");
  }
  await getDb().update(businessMembers).set({ role: parsed.data.role }).where(where);
  return NextResponse.json({ ok: true });
}

/** Rimuove una persona o annulla un invito. */
export async function DELETE(request: Request) {
  const { ctx, denied } = await requireStaffApi({ role: "owner" });
  if (denied) return denied;
  const parsed = z
    .object({ userId: z.string().max(64).optional(), inviteId: z.string().max(64).optional() })
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Richiesta non valida");
  const db = getDb();
  if (parsed.data.inviteId) {
    await db
      .delete(businessInvites)
      .where(and(eq(businessInvites.id, parsed.data.inviteId), eq(businessInvites.businessId, ctx.business.id)));
    return NextResponse.json({ ok: true });
  }
  if (!parsed.data.userId) return jsonError("Richiesta non valida");
  const where = and(eq(businessMembers.businessId, ctx.business.id), eq(businessMembers.userId, parsed.data.userId));
  const [member] = await db.select().from(businessMembers).where(where);
  if (!member) return jsonError("Persona non trovata", 404);
  if (member.role === "owner" && (await ownersCount(ctx.business.id)) <= 1) return jsonError("Serve almeno un titolare");
  await db.delete(businessMembers).where(where);
  return NextResponse.json({ ok: true });
}
