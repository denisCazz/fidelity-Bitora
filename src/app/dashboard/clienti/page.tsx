import type { Metadata } from "next";
import Link from "next/link";
import { ScanLine } from "lucide-react";
import { CardsManager } from "@/components/cards-manager";
import { cardRows } from "@/lib/card-rows";
import { requireStaff } from "@/lib/session";

export const metadata: Metadata = { title: "Clienti" };
export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const { business, role } = await requireStaff();
  const { cards, total } = await cardRows(business.id, "");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Clienti</h1>
        <p className="mt-1 text-muted">
          Il cliente ha la tessera con sé? In cassa basta inquadrarla. Da qui puoi cercarlo per nome.
        </p>
        <Link href="/dashboard/cassa" className="btn btn-primary mt-4">
          <ScanLine className="size-5" />
          Apri la cassa
        </Link>
      </div>
      <CardsManager
        goal={business.design.goal}
        isOwner={role === "owner"}
        news={business.news}
        newsAt={business.newsAt?.toISOString() ?? null}
        cards={cards}
        total={total}
      />
    </div>
  );
}
