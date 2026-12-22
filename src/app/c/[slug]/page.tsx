import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AccountLogin } from "@/components/account-login";
import { BitoraBadge } from "@/components/bitora-badge";
import { JsonLd } from "@/components/json-ld";
import { appUrl } from "@/lib/config";
import { BrandShell } from "@/components/brand-shell";
import { CardPreview } from "@/components/card-preview";
import { JoinCard } from "@/components/join-card";
import { issueFormToken, turnstileSiteKey } from "@/lib/anti-spam";
import { isBusinessActive } from "@/lib/billing";
import { getBusinessBySlug } from "@/lib/business";
import { atStamp } from "@/lib/card-design";
import { currentCustomer } from "@/lib/customer";
import { getCustomerCard } from "@/lib/loyalty";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/c/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const business = await getBusinessBySlug(slug);
  if (!business) return {};
  const published = business.status === "published";
  const description = business.design.tagline || `La tessera fedeltà digitale di ${business.name}: inquadra il QR in negozio e tienila nel telefono.`;
  return {
    title: `Tessera fedeltà ${business.name}`,
    description,
    alternates: { canonical: `/c/${business.slug}` },
    openGraph: { url: `/c/${business.slug}`, title: `Tessera fedeltà ${business.name}`, description },
    robots: published ? { index: true, follow: true } : { index: false, follow: false },
  };
}

/** Pagina aperta dal QR in negozio: accesso, oppure tessera aggiunta con un tocco. */
export default async function BusinessLandingPage({ params }: PageProps<"/c/[slug]">) {
  const { slug } = await params;
  const business = await getBusinessBySlug(slug);
  if (!business) notFound();
  const { design } = business;

  const customer = await currentCustomer();
  const existing = customer ? await getCustomerCard(customer.id, business.id) : null;
  if (existing) redirect(`/c/${slug}/tessera`);

  if (business.status !== "published" || !isBusinessActive(business)) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-medium">{business.name}</h1>
        <p className="mt-2 text-muted">La tessera fedeltà non è ancora attiva. Torna a trovarci presto!</p>
        <BitoraBadge className="mt-10" />
      </main>
    );
  }


  const join = { slug: business.slug, businessName: business.name, fields: design.signupFields };
  const ask = {
    phone: design.signupFields.phone !== "off" && !customer?.phone,
    birthday: design.signupFields.birthday !== "off" && !customer?.birthday,
  };

  const shopLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: business.name,
    url: design.website || `${appUrl()}/c/${business.slug}`,
    ...(design.address ? { address: design.address } : {}),
    ...(design.phone ? { telephone: design.phone } : {}),
    ...(business.hasLogo ? { logo: `${appUrl()}/api/logo/${business.id}` } : {}),
    ...(design.latitude != null && design.longitude != null
      ? { geo: { "@type": "GeoCoordinates", latitude: design.latitude, longitude: design.longitude } }
      : {}),
    makesOffer: { "@type": "Offer", name: `Tessera fedeltà: ${design.reward}`, price: "0", priceCurrency: "EUR" },
  };

  return (
    <>
    <JsonLd data={shopLd} />
    <BrandShell
      design={design}
      header={
        <header className="pb-4 text-center">
          <h1 className="text-3xl font-bold tracking-tight">{business.name}</h1>
          {design.tagline ? <p className="mt-2 opacity-85">{design.tagline}</p> : null}
        </header>
      }
    >
      <CardPreview
        design={design}
        logoUrl={business.hasLogo ? `/api/logo/${business.id}` : null}
        stamps={0}
        customerName={customer ? `${customer.firstName} ${customer.lastName}` : "Il tuo nome"}
      />
      <p className="text-center text-sm text-slate-500">
        {atStamp(design.goal)} ricevi <strong className="text-slate-900">{design.reward}</strong>.
      </p>
      {customer ? (
        <JoinCard join={join} firstName={customer.firstName} ask={ask} accent={design.accentColor} />
      ) : (
        <AccountLogin formToken={issueFormToken()} captchaSiteKey={turnstileSiteKey()} join={join} accent={design.accentColor} />
      )}
      <div className="flex flex-col items-center gap-3 text-center">
        {customer ? (
          <Link href="/tessere" className="text-sm text-cta underline">
            Le mie tessere
          </Link>
        ) : null}
        <BitoraBadge />
      </div>
    </BrandShell>
    </>
  );
}
