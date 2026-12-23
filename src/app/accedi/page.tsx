import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccessSwitch } from "@/components/access-switch";
import { AuthForm } from "@/components/auth-form";
import { LegalFooter } from "@/components/legal-footer";
import { PublicHeader } from "@/components/public-header";
import { currentUser } from "@/lib/business";

export const metadata: Metadata = {
  title: "Accesso aziende",
  description: "Accedi al pannello del tuo negozio per dare timbri, vedere i clienti e configurare la tessera fedeltà.",
  alternates: { canonical: "/accedi" },
};

/** Accesso dei negozi (titolari e staff): email e password. */
export default async function LoginPage({ searchParams }: PageProps<"/accedi">) {
  const { from } = await searchParams;
  const target = typeof from === "string" && (from.startsWith("/dashboard") || from.startsWith("/admin")) ? from : "/dashboard";
  if (await currentUser()) redirect(target);
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-md space-y-6 px-4 py-10 sm:py-14">
        <AccessSwitch mode="login" active="azienda" />
        <div>
          <h1 className="title-section">Entra nel pannello</h1>
          <p className="mt-2 text-muted">Per titolari e staff: timbri, clienti e tessera del tuo negozio.</p>
        </div>
        <AuthForm mode="login" redirectTo={target} />
      </main>
      <LegalFooter />
    </>
  );
}
