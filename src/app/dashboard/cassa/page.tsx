import type { Metadata } from "next";
import { CashDesk } from "@/components/cash-desk";
import { requireStaff } from "@/lib/session";

export const metadata: Metadata = { title: "Cassa" };
export const dynamic = "force-dynamic";

export default async function CashDeskPage() {
  const { business } = await requireStaff();
  return <CashDesk shopName={business.name} />;
}
