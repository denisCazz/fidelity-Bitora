import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BitoraBadge } from "@/components/bitora-badge";
import { CardPreview } from "@/components/card-preview";
import { CustomerLogin } from "@/components/customer-login";
import { issueFormToken, turnstileSiteKey } from "@/lib/anti-spam";
import { currentCardId } from "@/lib/auth";
import { getBusinessBySlug } from "@/lib/business";
import { getCardForBusiness } from "@/lib/loyalty";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/c/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const business = await getBusinessBySlug(slug);
  return business ? { title: `Tessera fedeltà ${business.name}`, description: business.design.tagline } : {};
}

/** Pagina aperta dal QR in negozio: accesso o iscrizione del cliente. */
export default async function BusinessLandingPage({ params }: PageProps<"/c/[slug]">) {
  const { slug } = await params;
  const business = await getBusinessBySlug(slug);
  if (!business) notFound();
  const { design } = business;

  if (business.status !== "published") {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-medium">{business.name}</h1>
        <p className="mt-2 text-muted">La tessera fedeltà non è ancora attiva. Torna a trovarci presto!</p>
        <BitoraBadge className="mt-10" />
      </main>
    );
  }

  const cardId = await currentCardId(business.id);
  if (cardId && (await getCardForBusiness(business.id, cardId))) redirect(`/c/${slug}/tessera`);

  return (
    <div className="min-h-dvh" style={{ background: `linear-gradient(180deg, ${design.backgroundColor} 0 260px, #f8fafc 260px)` }}>
      <main className="mx-auto max-w-md space-y-6 px-4 pt-10 pb-12 text-center">
        <header style={{ color: design.foregroundColor }}>
          <h1 className="text-3xl font-medium">{business.name}</h1>
          {design.tagline ? <p className="mt-2 opacity-85">{design.tagline}</p> : null}
        </header>
        <CardPreview design={design} logoUrl={business.hasLogo ? `/api/logo/${business.id}` : null} stamps={0} customerName="Il tuo nome" />
        <p className="text-sm text-muted">
          Al {design.goal}° timbro ricevi <strong className="text-slate-900">{design.reward}</strong>.
        </p>
        <CustomerLogin
          slug={business.slug}
          formToken={issueFormToken()}
          captchaSiteKey={turnstileSiteKey()}
          fields={design.signupFields}
          accent={design.accentColor}
        />
        <BitoraBadge />
      </main>
    </div>
  );
}
