import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { AcceptInvite } from "@/components/accept-invite";
import { SiteHeader } from "@/components/site-header";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { findInvite } from "@/lib/invites";

export const metadata: Metadata = { title: "Invito", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function InvitePage({ params }: PageProps<"/invito/[token]">) {
  const { token } = await params;
  const invite = await findInvite(token);
  const [existing] = invite ? await getDb().select({ id: users.id }).from(users).where(eq(users.email, invite.email)) : [];

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-md px-4 py-14">
        {invite ? (
          <>
            <h1 className="text-3xl font-bold tracking-tight">{invite.businessName}</h1>
            <p className="mt-2 mb-6 text-muted">
              Sei stato invitato {invite.role === "owner" ? "come titolare" : "come staff di cassa"}.
            </p>
            <AcceptInvite token={token} email={invite.email} hasAccount={Boolean(existing)} />
          </>
        ) : (
          <div className="panel text-center">
            <h1 className="text-2xl font-medium">Invito non valido</h1>
            <p className="mt-2 text-muted">Il link è scaduto o è già stato usato. Chiedi un nuovo invito al titolare.</p>
          </div>
        )}
      </main>
    </>
  );
}
