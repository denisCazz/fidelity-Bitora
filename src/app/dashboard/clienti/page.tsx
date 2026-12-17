import type { Metadata } from "next";
import { desc, eq, sql } from "drizzle-orm";
import { CardsManager } from "@/components/cards-manager";
import { getDb } from "@/lib/db";
import { loyaltyCards, walletRegistrations } from "@/lib/db/schema";
import { requireBusiness } from "@/lib/session";

export const metadata: Metadata = { title: "Clienti" };
export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const business = await requireBusiness();
  const rows = await getDb()
    .select({
      id: loyaltyCards.id,
      firstName: loyaltyCards.firstName,
      lastName: loyaltyCards.lastName,
      email: loyaltyCards.email,
      phone: loyaltyCards.phone,
      stamps: loyaltyCards.stamps,
      rewardsRedeemed: loyaltyCards.rewardsRedeemed,
      lastVisitAt: loyaltyCards.lastVisitAt,
      devices: sql<number>`(SELECT COUNT(*) FROM ${walletRegistrations} WHERE ${walletRegistrations.serial} = ${loyaltyCards.id})`,
    })
    .from(loyaltyCards)
    .where(eq(loyaltyCards.businessId, business.id))
    .orderBy(desc(loyaltyCards.updatedAt));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-medium">Clienti</h1>
        <p className="mt-1 text-muted">
          Per timbrare in cassa inquadra il QR sulla tessera del cliente con la fotocamera del telefono (dopo aver fatto
          l&apos;accesso qui).
        </p>
      </div>
      <CardsManager
        goal={business.design.goal}
        news={business.news}
        newsAt={business.newsAt?.toISOString() ?? null}
        cards={rows.map((row) => ({ ...row, devices: Number(row.devices), lastVisitAt: row.lastVisitAt?.toISOString() ?? null }))}
      />
    </div>
  );
}
