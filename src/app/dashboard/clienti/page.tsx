import type { Metadata } from "next";
import { inArray, sql } from "drizzle-orm";
import { CardsManager } from "@/components/cards-manager";
import { getDb } from "@/lib/db";
import { walletRegistrations } from "@/lib/db/schema";
import { listBusinessCards } from "@/lib/loyalty";
import { requireStaff } from "@/lib/session";

export const metadata: Metadata = { title: "Clienti" };
export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const { business, role } = await requireStaff();
  const cards = await listBusinessCards(business.id);
  const devices = cards.length
    ? await getDb()
        .select({ serial: walletRegistrations.serial, n: sql<number>`COUNT(*)` })
        .from(walletRegistrations)
        .where(inArray(walletRegistrations.serial, cards.map((card) => card.id)))
        .groupBy(walletRegistrations.serial)
    : [];
  const deviceCount = new Map(devices.map((row) => [row.serial, Number(row.n)]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Clienti</h1>
        <p className="mt-1 text-muted">
          Per timbrare in cassa inquadra il QR sulla tessera del cliente con la fotocamera del telefono (dopo aver fatto
          l&apos;accesso qui).
        </p>
      </div>
      <CardsManager
        goal={business.design.goal}
        isOwner={role === "owner"}
        news={business.news}
        newsAt={business.newsAt?.toISOString() ?? null}
        cards={cards.map((card) => ({
          id: card.id,
          firstName: card.customer.firstName,
          lastName: card.customer.lastName,
          email: card.customer.email,
          phone: card.customer.phone,
          stamps: card.stamps,
          rewardsRedeemed: card.rewardsRedeemed,
          devices: deviceCount.get(card.id) ?? 0,
          lastVisitAt: card.lastVisitAt?.toISOString() ?? null,
        }))}
      />
    </div>
  );
}
