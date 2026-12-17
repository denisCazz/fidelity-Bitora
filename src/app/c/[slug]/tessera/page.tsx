import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { Wallet } from "lucide-react";
import { BitoraBadge } from "@/components/bitora-badge";
import { CardPreview } from "@/components/card-preview";
import { LogoutButton } from "@/components/logout-button";
import { currentCardId } from "@/lib/auth";
import { getBusinessBySlug } from "@/lib/business";
import { rulesText } from "@/lib/card-design";
import { walletDownloadUrl } from "@/lib/customer";
import { getCardForBusiness } from "@/lib/loyalty";
import { getWalletConfig } from "@/lib/wallet/config";
import { cardNumber, staffCardUrl } from "@/lib/wallet/pass";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "La tua tessera", robots: { index: false } };

/** Tessera del cliente collegato: anteprima, QR da mostrare in cassa e download per Apple Wallet. */
export default async function CustomerCardPage({ params, searchParams }: PageProps<"/c/[slug]/tessera">) {
  const { slug } = await params;
  const { nuova } = await searchParams;
  const business = await getBusinessBySlug(slug);
  if (!business) notFound();
  const cardId = await currentCardId(business.id);
  const card = cardId ? await getCardForBusiness(business.id, cardId) : null;
  if (!card) redirect(`/c/${slug}`);

  const { design } = business;
  const qrSvg = await QRCode.toString(staffCardUrl(card.id), { type: "svg", margin: 0, errorCorrectionLevel: "M" });
  const walletReady = getWalletConfig().configured;
  const back = [
    ...(card.nudgeText ? [{ label: "Per te", value: card.nudgeText }] : []),
    ...(business.news ? [{ label: "Novità", value: business.news }] : []),
    { label: "Come funziona", value: rulesText(design) },
    { label: "Premi già ricevuti", value: String(card.rewardsRedeemed) },
    ...design.customFields.filter((field) => field.placement === "back"),
    ...(design.address ? [{ label: "Indirizzo", value: design.address }] : []),
    ...(design.phone ? [{ label: "Telefono", value: design.phone }] : []),
    ...(design.website ? [{ label: "Sito", value: design.website }] : []),
    ...(design.instagram ? [{ label: "Instagram", value: `@${design.instagram.replace(/^@/, "")}` }] : []),
  ];

  return (
    <div className="min-h-dvh" style={{ background: `linear-gradient(180deg, ${design.backgroundColor} 0 200px, #f8fafc 200px)` }}>
      <main className="mx-auto max-w-md space-y-6 px-4 pt-8 pb-12">
        <header className="flex items-center justify-between" style={{ color: design.foregroundColor }}>
          <p className="text-lg font-medium">{business.name}</p>
          <span className="rounded-full bg-white/90 px-3 py-1">
            <LogoutButton endpoint={`/api/c/${slug}/logout`} redirectTo={`/c/${slug}`} />
          </span>
        </header>

        {nuova ? (
          <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            Benvenuto {card.firstName}! La tua tessera è pronta. Ti abbiamo mandato il link anche via email.
          </p>
        ) : null}

        <CardPreview
          design={design}
          logoUrl={business.hasLogo ? `/api/logo/${business.id}` : null}
          stamps={card.stamps}
          customerName={`${card.firstName} ${card.lastName}`}
          qrSvg={qrSvg}
          cardNumber={cardNumber(card.id)}
        />

        <div className="space-y-2 text-center">
          {walletReady ? (
            <a
              href={walletDownloadUrl(card.id, card.authToken)}
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-black px-6 font-medium text-white"
            >
              <Wallet className="size-5" />
              Aggiungi a Apple Wallet
            </a>
          ) : (
            <p className="text-sm text-muted">L&apos;aggiunta ad Apple Wallet sarà disponibile a breve.</p>
          )}
          <p className="text-xs text-muted">Mostra il QR in cassa per ricevere il timbro. Puoi riaprire questa pagina quando vuoi.</p>
        </div>

        <section className="panel space-y-3">
          {back.map((item) => (
            <div key={item.label}>
              <p className="text-xs font-medium uppercase tracking-wide text-muted">{item.label}</p>
              <p className="text-sm whitespace-pre-line">{item.value}</p>
            </div>
          ))}
        </section>
        <div className="text-center">
          <BitoraBadge />
        </div>
      </main>
    </div>
  );
}
