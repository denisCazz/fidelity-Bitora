import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { COMPANY, RETENTION, SUBPROCESSORS } from "@/lib/legal";

export const metadata: Metadata = { title: "Informativa privacy", description: "Come Fidelity by Bitora tratta i dati di clienti e negozi: ruoli, finalità, conservazione, fornitori e diritti GDPR.", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Informativa privacy"
      intro={
        <>
          <p>
            <strong>In breve.</strong> Raccogliamo solo i dati che servono a far funzionare le tessere fedeltà. Non li
            vendiamo, non facciamo pubblicità e non profiliamo nessuno. Puoi scaricare i tuoi dati o cancellare il tuo
            account in qualsiasi momento, da solo, dall&apos;area clienti o dal pannello del negozio.
          </p>
          <p className="mt-2">
            Ogni negozio è titolare dei dati della propria tessera fedeltà e ha una sua informativa, che trovi nella pagina
            di iscrizione del negozio. Qui trovi come li trattiamo noi, Bitora.
          </p>
        </>
      }
    >
      <h2>1. Chi è il titolare del trattamento</h2>
      <p>
        {COMPANY.brand} è un prodotto di {COMPANY.holder}, P.IVA {COMPANY.vat}, con sede a {COMPANY.city}. Per qualsiasi
        richiesta sulla privacy scrivi a <a href={`mailto:${COMPANY.privacyEmail}`}>{COMPANY.privacyEmail}</a>.
      </p>
      <p>Bitora ha due ruoli diversi, a seconda dei dati:</p>
      <ul>
        <li>
          <strong>Titolare</strong> per gli account dei negozi (titolari e staff), per l&apos;account cliente Bitora (accesso
          e pagina «Le mie tessere») e per i dati tecnici e di sicurezza della piattaforma.
        </li>
        <li>
          <strong>Responsabile del trattamento</strong> (art. 28 GDPR) per i dati della tessera fedeltà di ciascun negozio:
          iscrizione, timbri, premi, notifiche. Per questi dati il titolare è il negozio, che li tratta secondo la propria
          informativa; Bitora agisce solo su sue istruzioni, in base all&apos;
          <Link href="/dpa">Accordo sul trattamento dei dati</Link>.
        </li>
      </ul>

      <h2>2. Quali dati trattiamo</h2>
      <table>
        <thead>
          <tr>
            <th>Chi</th>
            <th>Dati</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Clienti</td>
            <td>
              Email, nome e cognome; telefono e data di nascita solo se il negozio li chiede; tessere, timbri e premi; per chi
              usa Apple o Google Wallet, l&apos;identificativo tecnico del dispositivo per gli aggiornamenti della tessera.
            </td>
          </tr>
          <tr>
            <td>Negozi</td>
            <td>
              Nome ed email di titolari e staff, password (salvata solo in forma cifrata, non leggibile), dati legali e di
              contatto del negozio, configurazione della tessera, stato dell&apos;abbonamento. La partita IVA viene verificata su VIES, il servizio
              della Commissione europea.
            </td>
          </tr>
          <tr>
            <td>Pagamenti</td>
            <td>
              Gestiti da Stripe: Bitora non vede né conserva i dati della carta. Conserviamo solo gli identificativi Stripe e
              lo stato dell&apos;abbonamento.
            </td>
          </tr>
          <tr>
            <td>Tutti</td>
            <td>
              Dati tecnici di sicurezza: un&apos;impronta non reversibile (hash) dell&apos;indirizzo IP all&apos;iscrizione e
              registri tecnici del server.
            </td>
          </tr>
        </tbody>
      </table>

      <h2>3. Perché e su quale base giuridica</h2>
      <ul>
        <li>
          <strong>Fornire il servizio</strong> (account, accesso con codice via email, tessere, timbri, notifiche di servizio,
          pannello dei negozi, abbonamento): esecuzione del contratto o delle condizioni d&apos;uso, art. 6.1.b GDPR.
        </li>
        <li>
          <strong>Adempimenti di legge</strong> (fatturazione, richieste delle autorità): art. 6.1.c GDPR.
        </li>
        <li>
          <strong>Sicurezza e prevenzione degli abusi</strong> (limiti ai tentativi, protezione anti-bot, registri tecnici):
          legittimo interesse, art. 6.1.f GDPR.
        </li>
        <li>
          <strong>Statistiche anonime sulle visite</strong> al sito con Umami, installato su un server di Bitora: senza
          cookie, senza conservare l&apos;indirizzo IP e senza identificare chi visita; legittimo interesse a migliorare il
          sito, art. 6.1.f GDPR.
        </li>
        <li>
          <strong>Novità e promozioni dei negozi</strong> (messaggi a tutti i clienti, inviti a tornare, auguri di compleanno): solo con il tuo
          consenso facoltativo, dato separatamente a ogni negozio e revocabile quando vuoi (art. 6.1.a GDPR). Senza consenso
          ricevi solo le notifiche di servizio, come i timbri.
        </li>
      </ul>
      <p>Bitora non usa i tuoi dati per fini pubblicitari propri, non li vende e non prende decisioni automatizzate su di te.</p>

      <h2>4. Per quanto tempo</h2>
      <ul>
        <li>Account cliente e tessere: finché non li cancelli. Lasciando un negozio, la sua tessera viene eliminata subito.</li>
        <li>Account dei negozi: per la durata del servizio.</li>
        <li>
          Negozi sospesi o disdetti: i dati restano {Math.round(RETENTION.inactiveBusinessDays / 30)} mesi per consentire la
          riattivazione, poi vengono cancellati. Il titolare può cancellarli prima, in qualsiasi momento.
        </li>
        <li>Codici di accesso via email: {RETENTION.loginCodesDays} giorni. Inviti allo staff non usati: {RETENTION.invitesDays} giorni.</li>
        <li>Impronta dell&apos;indirizzo IP: {RETENTION.ipHashDays} giorni.</li>
        <li>Dati di fatturazione: per il tempo previsto dalla legge (di norma 10 anni), presso Stripe e nella contabilità.</li>
      </ul>

      <h2>5. A chi li comunichiamo</h2>
      <p>
        Ai negozi a cui ti iscrivi, solo per la loro tessera: ogni negozio vede esclusivamente i propri clienti. E ai
        fornitori che ci aiutano a erogare il servizio, nominati responsabili o sub-responsabili:
      </p>
      <table>
        <thead>
          <tr>
            <th>Fornitore</th>
            <th>Per cosa</th>
            <th>Dove</th>
          </tr>
        </thead>
        <tbody>
          {SUBPROCESSORS.map((item) => (
            <tr key={item.name}>
              <td>{item.name}</td>
              <td>{item.purpose}</td>
              <td>{item.location}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Quando i dati escono dall&apos;Unione europea, il trasferimento è protetto dalle clausole contrattuali standard della
        Commissione europea o dal Data Privacy Framework UE-USA.
      </p>

      <h2>6. I tuoi diritti</h2>
      <p>
        Hai diritto di accedere ai tuoi dati, correggerli, cancellarli, limitarne il trattamento, opporti, riceverli in un
        formato portabile e revocare in qualsiasi momento i consensi dati (artt. 15-22 GDPR). Molto puoi farlo da solo:
      </p>
      <ul>
        <li>
          <strong>Clienti</strong>: in <Link href="/tessere">Le mie tessere</Link> → «Privacy e dati» puoi modificare il
          profilo, scaricare tutti i tuoi dati, attivare o disattivare le novità di ogni negozio, uscire da un negozio o
          cancellare l&apos;account.
        </li>
        <li>
          <strong>Negozi</strong>: nel pannello → «Abbonamento e dati» puoi esportare i clienti, disdire l&apos;abbonamento e
          cancellare il negozio.
        </li>
      </ul>
      <p>
        Per tutto il resto scrivi a <a href={`mailto:${COMPANY.privacyEmail}`}>{COMPANY.privacyEmail}</a>: rispondiamo entro
        30 giorni. Puoi anche presentare reclamo al Garante per la protezione dei dati personali (
        <a href="https://www.garanteprivacy.it">www.garanteprivacy.it</a>).
      </p>

      <h2>7. Sicurezza</h2>
      <p>
        Connessioni cifrate (HTTPS), password salvate solo come hash, sessioni in cookie protetti, dati di ogni negozio
        separati e accessibili solo al suo staff, accesso amministrativo all&apos;infrastruttura limitato. In caso di
        violazione dei dati informiamo i negozi interessati e, quando previsto, il Garante e le persone coinvolte.
      </p>

      <h2>8. Minori</h2>
      <p>Il servizio non è rivolto a minori di 14 anni, che non possono creare un account.</p>

      <h2>9. Cookie</h2>
      <p>
        Usiamo solo cookie tecnici, necessari per restare collegati, e statistiche di visita anonime senza cookie. Dettagli nella <Link href="/cookie">Cookie policy</Link>.
      </p>

      <h2>10. Modifiche</h2>
      <p>
        Se cambiamo questa informativa in modo rilevante, lo segnaliamo sul sito e, ai negozi, nel pannello. La data in
        cima indica l&apos;ultima versione.
      </p>
    </LegalPage>
  );
}
