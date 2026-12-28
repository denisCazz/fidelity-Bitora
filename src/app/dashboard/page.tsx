import Link from "next/link";
import { and, count, eq, gte, isNotNull, isNull, or, sql } from "drizzle-orm";
import { CheckCircle2, Circle } from "lucide-react";
import { appUrl } from "@/lib/config";
import { getDb } from "@/lib/db";
import { loyaltyCards, loyaltyStamps, walletRegistrations } from "@/lib/db/schema";
import { requireStaff } from "@/lib/session";
import { addMinutes } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { business, role } = await requireStaff();
  const isOwner = role === "owner";
  const db = getDb();
  const [[cards], [inWallet], [ready], [visits]] = await Promise.all([
    db.select({ n: count() }).from(loyaltyCards).where(eq(loyaltyCards.businessId, business.id)),
    db
      // Una volta sola chi ha la tessera su più telefoni, iPhone o Android.
      .select({ n: sql<number>`COUNT(DISTINCT ${loyaltyCards.id})` })
      .from(loyaltyCards)
      .leftJoin(walletRegistrations, eq(walletRegistrations.serial, loyaltyCards.id))
      .where(and(eq(loyaltyCards.businessId, business.id), or(isNotNull(walletRegistrations.serial), isNotNull(loyaltyCards.googleSavedAt)))),
    db
      .select({ n: count() })
      .from(loyaltyCards)
      .where(and(eq(loyaltyCards.businessId, business.id), gte(loyaltyCards.stamps, business.design.goal))),
    db
      .select({ n: count() })
      .from(loyaltyStamps)
      .where(
        and(
          eq(loyaltyStamps.businessId, business.id),
          eq(loyaltyStamps.reason, "visit"),
          isNull(loyaltyStamps.undoneAt),
          gte(loyaltyStamps.createdAt, addMinutes(new Date(), -30 * 24 * 60)),
        ),
      ),
  ]);

  const published = business.status === "published";
  const checklist = [
    { done: true, label: "Account creato" },
    { done: business.hasLogo || business.updatedAt.getTime() - business.createdAt.getTime() > 1000, label: "Tessera personalizzata (logo, colori, premio)", href: isOwner ? "/dashboard/tessera" : undefined },
    { done: published, label: "Tessera pubblicata", href: isOwner ? "/dashboard/tessera" : undefined },
    { done: published && Number(cards.n) > 0, label: "QR stampato e primo cliente iscritto", href: "/dashboard/qr" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{business.name}</h1>
        <p className="mt-1 text-muted">
          {published ? (
            <>
              Tessera attiva su{" "}
              <a href={`/c/${business.slug}`} className="text-cta underline" target="_blank" rel="noreferrer">
                {appUrl().replace(/^https?:\/\//, "")}/c/{business.slug}
              </a>
            </>
          ) : (
            "Tessera in bozza: configurala e pubblicala per ottenere il QR."
          )}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Tessere" value={Number(cards.n)} />
        <Stat label="Nel Wallet" value={Number(inWallet.n)} />
        <Stat label="Premi da consegnare" value={Number(ready.n)} />
        <Stat label="Timbri ultimi 30 giorni" value={Number(visits.n)} />
      </div>

      <section className="panel">
        <h2 className="text-xl font-semibold">Per partire</h2>
        <ul className="mt-4 space-y-3">
          {checklist.map((item) => (
            <li key={item.label} className="flex items-center gap-3">
              {item.done ? <CheckCircle2 className="size-5 text-emerald-600" /> : <Circle className="size-5 text-slate-300" />}
              {item.href && !item.done ? (
                <Link href={item.href} className="text-cta underline">
                  {item.label}
                </Link>
              ) : (
                <span className={item.done ? "text-muted" : ""}>{item.label}</span>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="panel">
      <p className="text-sm leading-tight text-muted">{label}</p>
      <p className="mt-1 text-3xl font-medium tabular-nums">{value}</p>
    </div>
  );
}
