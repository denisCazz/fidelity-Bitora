import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { StampPanel } from "@/components/stamp-panel";
import { getDb } from "@/lib/db";
import { loyaltyStamps } from "@/lib/db/schema";
import { resolveStaffContext } from "@/lib/business";
import { countDevices, getCard } from "@/lib/loyalty";
import { formatRomeDate } from "@/lib/time";
import { cardNumber } from "@/lib/wallet/pass";

export const metadata: Metadata = { title: "Cliente" };
export const dynamic = "force-dynamic";

const REASONS = { visit: "Timbro", manual: "Correzione", redeem: "Premio consegnato", birthday: "Regalo di compleanno" } as const;

export default async function CustomerPage({ params }: PageProps<"/dashboard/clienti/[id]">) {
  const { id } = await params;
  // Si apre inquadrando il QR della tessera: vale per qualunque negozio di cui
  // l'utente fa parte, anche se nel pannello ne ha aperto un altro.
  const card = await getCard(id);
  const result = await resolveStaffContext(card?.businessId ?? "-");
  if (!card || result.status !== "ok") notFound();
  const { business } = result.context;

  const history = await getDb()
    .select()
    .from(loyaltyStamps)
    .where(eq(loyaltyStamps.cardId, card.id))
    .orderBy(desc(loyaltyStamps.createdAt))
    .limit(20);

  return (
    <div className="mx-auto max-w-md space-y-6">
      <Link href="/dashboard/clienti" className="text-sm text-cta underline">
        ← Tutti i clienti
      </Link>
      <div>
        <p className="text-sm text-muted">{business.name}</p>
        <h1 className="text-3xl font-bold tracking-tight">
          {card.customer.firstName} {card.customer.lastName}
        </h1>
        <p className="text-muted">
          {card.customer.email}
          {card.customer.phone ? ` · ${card.customer.phone}` : ""} · n. {cardNumber(card.id)}
        </p>
      </div>
      <StampPanel cardId={card.id} initialStamps={card.stamps} goal={business.design.goal} initialDevices={await countDevices(card.id)} initialGoogle={Boolean(card.googleSavedAt)} />
      <section className="panel">
        <h2 className="font-medium">Ultimi movimenti</h2>
        {history.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Nessun timbro ancora.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line text-sm">
            {history.map((row) => (
              <li key={row.id} className="flex justify-between py-2">
                <span>
                  {REASONS[row.reason]} ({row.delta > 0 ? `+${row.delta}` : row.delta}){row.undoneAt ? " · annullato" : ""}
                </span>
                <span className="text-muted">{formatRomeDate(row.createdAt, { dateStyle: "short", timeStyle: "short" })}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-muted">Premi ricevuti finora: {card.rewardsRedeemed}</p>
      </section>
    </div>
  );
}
