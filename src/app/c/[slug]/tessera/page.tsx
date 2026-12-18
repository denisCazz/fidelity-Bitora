import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BellRing, Wallet } from "lucide-react";
import { BitoraBadge } from "@/components/bitora-badge";
import { BrandShell } from "@/components/brand-shell";
import { CardPreview } from "@/components/card-preview";
import { getBusinessBySlug } from "@/lib/business";
import { rulesText } from "@/lib/card-design";
import { currentCustomer, walletDownloadUrl } from "@/lib/customer";
import { getCustomerCard } from "@/lib/loyalty";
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

      {walletReady ? (
        <section className="panel space-y-3 text-center">
          <a
            href={walletDownloadUrl(card.id, card.authToken)}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-black px-6 font-medium text-white"
          >
            <Wallet className="size-5" />
            Aggiungi a Apple Wallet
          </a>
          <p className="flex items-start gap-2 text-left text-xs text-slate-500">
            <BellRing className="mt-0.5 size-4 shrink-0" />
            Nel Wallet la tessera si aggiorna da sola e ti avvisa a ogni timbro e quando il negozio ha una novità. Se le
            notifiche non arrivano: apri la tessera nel Wallet, tocca «…» e attiva «Consenti notifiche».
          </p>
        </section>
      ) : null}

      <section className="panel space-y-3">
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
