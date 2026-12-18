import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { BellRing, Wallet } from "lucide-react";
import { BitoraBadge } from "@/components/bitora-badge";
import { BrandShell } from "@/components/brand-shell";
import { CardPreview } from "@/components/card-preview";
import { getBusinessBySlug } from "@/lib/business";
import { rulesText } from "@/lib/card-design";
import { currentCustomer, walletDownloadUrl } from "@/lib/customer";
import { getCustomerCard } from "@/lib/loyalty";
import { getGoogleWalletConfig } from "@/lib/google-wallet";
import { getWalletConfig } from "@/lib/wallet/config";
import { cardNumber, staffCardUrl } from "@/lib/wallet/pass";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "La tua tessera", robots: { index: false } };

/** Tessera del cliente: QR da mostrare in cassa, download per Apple Wallet, retro. */
export default async function CustomerCardPage({ params, searchParams }: PageProps<"/c/[slug]/tessera">) {
  const { slug } = await params;
  const { nuova } = await searchParams;
  const business = await getBusinessBySlug(slug);
  if (!business) notFound();
  const customer = await currentCustomer();
  const card = customer ? await getCustomerCard(customer.id, business.id) : null;
  if (!card) redirect(`/c/${slug}`);

  const { design } = business;
  const appleReady = getWalletConfig().configured;
  const google = getGoogleWalletConfig();
  const googleReady = google.configured && google.public;
  // Su Android il pulsante Google viene prima.
  const isAndroid = /android/i.test((await headers()).get("user-agent") ?? "");
  const appleButton = appleReady ? (
    <a
      key="apple"
      href={walletDownloadUrl(card.id, card.authToken)}
      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-black px-6 font-medium text-white"
    >
      <Wallet className="size-5" />
      Aggiungi a Apple Wallet
    </a>
  ) : null;
  const googleButton = googleReady ? (
    <a
      key="google"
      href={`/api/google-wallet/save/${card.id}?t=${encodeURIComponent(card.authToken)}`}
      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 font-medium text-slate-900"
    >
      <GoogleWalletIcon />
      Aggiungi a Google Wallet
    </a>
  ) : null;
  const buttons = isAndroid ? [googleButton, appleButton] : [appleButton, googleButton];
  const back = [
    ...(card.marketingConsentAt && card.nudgeText ? [{ label: "Per te", value: card.nudgeText }] : []),
    ...(card.marketingConsentAt && business.news ? [{ label: "Novità", value: business.news }] : []),
    { label: "Come funziona", value: rulesText(design) },
    { label: "Premi già ricevuti", value: String(card.rewardsRedeemed) },
    ...design.customFields.filter((field) => field.placement === "back"),
    ...(design.address ? [{ label: "Indirizzo", value: design.address }] : []),
    ...(design.phone ? [{ label: "Telefono", value: design.phone }] : []),
    ...(design.website ? [{ label: "Sito", value: design.website }] : []),
    ...(design.instagram ? [{ label: "Instagram", value: `@${design.instagram.replace(/^@/, "")}` }] : []),
  ];

  return (
    <BrandShell
      design={design}
      header={
        <div className="flex items-center justify-between gap-3">
          <Link href="/tessere" className="rounded-full bg-white/15 px-3 py-1.5 text-sm backdrop-blur hover:bg-white/25">
            ← Le mie tessere
          </Link>
          <p className="truncate text-sm opacity-80">{business.name}</p>
        </div>
      }
    >
      {nuova ? (
        <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 shadow-sm">
          Benvenuto {card.customer.firstName}! La tessera è pronta: la ritrovi in «Le mie tessere» con quelle degli altri
          negozi.
        </p>
      ) : null}

      <CardPreview
        design={design}
        logoUrl={business.hasLogo ? `/api/logo/${business.id}` : null}
        stamps={card.stamps}
        customerName={`${card.customer.firstName} ${card.customer.lastName}`}
        qrValue={staffCardUrl(card.id)}
        cardNumber={cardNumber(card.id)}
        large
      />
      <p className="text-center text-sm text-slate-500">Mostra il QR in cassa per ricevere il timbro.</p>

      {appleReady || googleReady || isAndroid ? (
        <section className="panel space-y-3 text-center">
          {buttons}
          {!googleReady ? (
            <p className={`rounded-xl px-3 py-2.5 text-left text-sm ${isAndroid ? "bg-sky-50 text-sky-900" : "text-xs text-slate-500"}`}>
              <strong>Google Wallet in arrivo prossimamente.</strong> Intanto la tua tessera è sempre qui sul sito: tienila
              a portata di mano aggiungendo questa pagina alla schermata Home del telefono, e mostra il QR in cassa.
            </p>
          ) : null}
          <p className="flex items-start gap-2 text-left text-xs text-slate-500">
            <BellRing className="mt-0.5 size-4 shrink-0" />
            Nel Wallet la tessera si aggiorna da sola e ti avvisa a ogni timbro e quando il negozio ha una novità. Su iPhone,
            se le notifiche non arrivano: apri la tessera nel Wallet, tocca «…» e attiva «Consenti notifiche».
          </p>
        </section>
      ) : null}

      <section className="panel space-y-3">
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
          <a href={`/c/${slug}/privacy`} className="text-cta underline">Informativa privacy del negozio</a>
          <a href="/tessere#privacy" className="text-cta underline">Gestisci consensi e dati</a>
        </p>
        {back.map((item) => (
          <div key={item.label}>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{item.label}</p>
            <p className="text-sm whitespace-pre-line">{item.value}</p>
          </div>
        ))}
      </section>
      <div className="text-center">
        <BitoraBadge />
      </div>
    </BrandShell>
  );
}

function GoogleWalletIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="3" fill="#4285F4" />
      <rect x="3" y="8" width="18" height="3" fill="#34A853" />
      <rect x="3" y="11" width="18" height="3" fill="#FBBC04" />
      <rect x="3" y="14" width="18" height="2.5" fill="#EA4335" />
    </svg>
  );
}
