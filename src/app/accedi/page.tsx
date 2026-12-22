import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Store, UserRound } from "lucide-react";
import { AuthForm } from "@/components/auth-form";
import { LegalFooter } from "@/components/legal-footer";
import { PublicHeader } from "@/components/public-header";
import { currentUserId } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Accesso negozi",
  description: "Accedi al pannello del tuo negozio per dare timbri, vedere i clienti e configurare la tessera fedeltà.",
  alternates: { canonical: "/accedi" },
};

/** Accesso dei negozi (titolari e staff): email e password. */
export default async function LoginPage({ searchParams }: PageProps<"/accedi">) {
  const { from } = await searchParams;
  const target = typeof from === "string" && (from.startsWith("/dashboard") || from.startsWith("/admin")) ? from : "/dashboard";
  if (await currentUserId()) redirect(target);
  return (
    <>
      <PublicHeader current="negozi" />
      <main className="mx-auto grid max-w-4xl gap-8 px-4 py-12 md:grid-cols-[1fr_18rem]">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium uppercase tracking-widest text-cta">
            <Store className="size-4" /> Area negozi
          </p>
          <h1 className="mt-2 mb-6 text-3xl font-bold tracking-tight">Accedi al pannello del tuo negozio</h1>
          <AuthForm mode="login" redirectTo={target} />
        </div>
        <aside className="h-fit rounded-2xl border border-dashed border-line p-5 text-sm">
          <UserRound className="size-6 text-muted" />
          <p className="mt-2 font-medium">Sei un cliente?</p>
          <p className="mt-1 text-muted">Le tue tessere sono nell&apos;area clienti: si entra con un codice via email, senza password.</p>
          <Link href="/tessere" className="mt-3 inline-block text-cta underline">
            Vai all&apos;area clienti
          </Link>
        </aside>
      </main>
      <LegalFooter />
    </>
  );
}
