import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { AccountLogin } from "@/components/account-login";
import { BitoraBadge } from "@/components/bitora-badge";
import { CardTile } from "@/components/card-tile";
import { LogoutButton } from "@/components/logout-button";
import { LegalFooter } from "@/components/legal-footer";
import { PrivacyPanel } from "@/components/privacy-panel";
import { ProfileForm } from "@/components/profile-form";
import Link from "next/link";
import { PublicHeader } from "@/components/public-header";
import { SiteHeader } from "@/components/site-header";
import { issueFormToken, turnstileSiteKey } from "@/lib/anti-spam";
import { normalizeDesign } from "@/lib/card-design";
import { currentCustomer } from "@/lib/customer";
import { getDb } from "@/lib/db";
import { businesses, loyaltyCards } from "@/lib/db/schema";

export const metadata: Metadata = {
  title: "Le mie tessere",
  description: "Area clienti: tutte le tue tessere fedeltà dei negozi Bitora in un posto solo. Accedi con la tua email, senza password.",
  alternates: { canonical: "/tessere" },
};
export const dynamic = "force-dynamic";

/** Tutte le tessere del cliente, di tutti i negozi in cui si è iscritto. */
export default async function MyCardsPage({ searchParams }: PageProps<"/tessere">) {
  const { cancellato } = await searchParams;
  const customer = await currentCustomer();

  if (!customer) {
    return (
      <>
        <PublicHeader current="clienti" />
        <main className="mx-auto max-w-md space-y-6 px-4 py-12">
          {cancellato ? (
            <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              Il tuo account e tutte le tue tessere sono stati cancellati.
            </p>
          ) : null}
          <div>
            <p className="text-sm font-medium uppercase tracking-widest text-cta">Area clienti</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Le mie tessere</h1>
            <p className="mt-1 text-muted">Tutte le tue tessere fedeltà dei negozi Bitora, in un posto solo.</p>
          </div>
          <AccountLogin formToken={issueFormToken()} captchaSiteKey={turnstileSiteKey()} />
          <p className="text-center text-sm text-muted">
            Hai un negozio?{" "}
            <Link href="/accedi" className="text-cta underline">
              Vai all&apos;accesso negozi
            </Link>
          </p>
        </main>
        <LegalFooter />
      </>
    );
  }

  const rows = await getDb()
    .select({
      cardId: loyaltyCards.id,
      stamps: loyaltyCards.stamps,
      marketing: loyaltyCards.marketingConsentAt,
      slug: businesses.slug,
      name: businesses.name,
      design: businesses.design,
      businessId: businesses.id,
      logoMime: businesses.logoMime,
    })
    .from(loyaltyCards)
    .innerJoin(businesses, eq(businesses.id, loyaltyCards.businessId))
    .where(eq(loyaltyCards.customerId, customer.id))
    .orderBy(desc(loyaltyCards.updatedAt));

  return (
    <>
      <SiteHeader>
        <LogoutButton endpoint="/api/account/logout" redirectTo="/tessere" />
      </SiteHeader>
      <main className="mx-auto max-w-3xl space-y-8 px-4 py-10">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Ciao {customer.firstName}</h1>
          <p className="mt-1 text-muted">
            {rows.length === 0
              ? "Non hai ancora tessere: inquadra il QR in un negozio Bitora per aggiungerne una."
              : `Hai ${rows.length === 1 ? "1 tessera" : `${rows.length} tessere`}. Tocca una tessera per il QR da mostrare in cassa e per aggiungerla ad Apple Wallet.`}
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {rows.map((row) => (
            <CardTile
              key={row.cardId}
              href={`/c/${row.slug}/tessera`}
              name={row.name}
              design={normalizeDesign(row.design, row.name)}
              logoUrl={row.logoMime ? `/api/logo/${row.businessId}` : null}
              stamps={row.stamps}
            />
          ))}
        </div>
        <ProfileForm
          email={customer.email}
          initial={{
            firstName: customer.firstName,
            lastName: customer.lastName,
            phone: customer.phone,
            birthday: customer.birthday ?? "",
          }}
        />
        <PrivacyPanel items={rows.map((row) => ({ slug: row.slug, name: row.name, marketing: Boolean(row.marketing) }))} />
        <div className="text-center">
          <BitoraBadge />
        </div>
      </main>
      <LegalFooter />
    </>
  );
}
