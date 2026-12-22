import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LegalPage } from "@/components/legal-page";
import { taxIdLabel } from "@/lib/tax-id";
import { getBusinessBySlug } from "@/lib/business";
import { COMPANY, isLegalComplete } from "@/lib/legal";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/c/[slug]/privacy">): Promise<Metadata> {
  const { slug } = await params;
  const business = await getBusinessBySlug(slug);
  return { title: business ? `Informativa privacy · ${business.name}` : "Informativa privacy" };
}

/** Informativa per i clienti della tessera di un negozio (art. 13 GDPR), con i dati legali del negozio. */
export default async function BusinessPrivacyPage({ params }: PageProps<"/c/[slug]/privacy">) {
  const { slug } = await params;
  const business = await getBusinessBySlug(slug);
  if (!business) notFound();
  const legal = isLegalComplete(business.legal) ? business.legal : null;
  const fields = business.design.signupFields;
  const extra = [fields.phone !== "off" ? "telefono" : null, fields.birthday !== "off" ? "data di nascita" : null].filter(Boolean);

  return (
    <LegalPage
      title={`Informativa privacy · ${business.name}`}
      intro={
        <p>
          Questa informativa riguarda la tessera fedeltà di <strong>{business.name}</strong>. Per il tuo account Bitora (accesso
          e «Le mie tessere») vale l&apos;<Link href="/privacy">informativa di Bitora</Link>.
        </p>
      }
    >
      <h2>1. Titolare del trattamento</h2>
      {legal ? (
        <p>
          {legal.legalName}, {taxIdLabel(legal.vatNumber)} {legal.vatNumber}, {legal.address}. Contatto: <a href={`mailto:${legal.email}`}>{legal.email}</a>.
        </p>
      ) : (
        <p>{business.name}. I dati legali completi sono in aggiornamento: per richieste scrivi a {COMPANY.privacyEmail}, che le inoltra al negozio.</p>
      )}
      <p>
        La piattaforma della tessera è fornita da {COMPANY.holder} ({COMPANY.brand}), P.IVA {COMPANY.vat}, che tratta i
        dati per conto del negozio come responsabile del trattamento (art. 28 GDPR).
      </p>

      <h2>2. Dati trattati</h2>
      <p>
        Nome, cognome ed email{extra.length ? `, ${extra.join(" e ")}` : ""}; timbri, premi ricevuti e date delle visite; i
        consensi che hai dato; se aggiungi la tessera ad Apple o Google Wallet, un identificativo tecnico del dispositivo per
        aggiornarla.
      </p>

      <h2>3. Finalità e basi giuridiche</h2>
      <ul>
        <li>
          <strong>Gestire la tessera fedeltà</strong>: iscrizione, timbri, premi e notifiche di servizio (ad esempio quando
          ricevi un timbro). Base: esecuzione del regolamento della tessera che accetti iscrivendoti (art. 6.1.b GDPR).
        </li>
        <li>
          <strong>Novità e promozioni del negozio</strong> (messaggi a tutti i clienti, inviti a tornare, auguri di compleanno): solo se dai il
          consenso facoltativo, revocabile in qualsiasi momento da «Le mie tessere» (art. 6.1.a GDPR). Se non lo dai, la tessera
          funziona comunque.
        </li>
      </ul>
      <p>I dati non sono usati per decisioni automatizzate né ceduti a terzi per loro finalità.</p>

      <h2>4. Conservazione</h2>
      <p>
        Finché resti iscritto alla tessera. Se esci dal negozio o cancelli l&apos;account i dati della tessera sono eliminati
        subito; se il negozio chiude il programma, sono eliminati con il suo account.
      </p>

      <h2>5. Destinatari</h2>
      <p>
        Il personale del negozio autorizzato e Bitora con i suoi fornitori tecnici (hosting nell&apos;UE, email, Apple/Google
        Wallet), elencati nell&apos;<Link href="/privacy">informativa di Bitora</Link>.
      </p>

      <h2>6. I tuoi diritti</h2>
      <p>
        Puoi accedere ai dati, correggerli, cancellarli, chiederne la portabilità, opporti e revocare il consenso. Molto puoi
        farlo da solo in <Link href="/tessere">Le mie tessere</Link> → «Privacy e dati»; per il resto scrivi
        {legal ? (
          <>
            {" "}a <a href={`mailto:${legal.email}`}>{legal.email}</a>
          </>
        ) : null}{" "}
        o a <a href={`mailto:${COMPANY.privacyEmail}`}>{COMPANY.privacyEmail}</a>. Puoi anche rivolgerti al Garante per la
        protezione dei dati personali.
      </p>
    </LegalPage>
  );
}
