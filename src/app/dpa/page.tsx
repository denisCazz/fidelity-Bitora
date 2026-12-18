import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { COMPANY, RETENTION, SUBPROCESSORS } from "@/lib/legal";

export const metadata: Metadata = { title: "Accordo sul trattamento dei dati", description: "Accordo art. 28 GDPR tra i negozi e Bitora per i dati dei clienti delle tessere fedeltà.", alternates: { canonical: "/dpa" } };

export default function DpaPage() {
  return (
    <LegalPage
      title="Accordo sul trattamento dei dati (art. 28 GDPR)"
      intro={
        <p>
          <strong>In breve.</strong> I dati dei clienti della tua tessera sono tuoi: tu sei il titolare del trattamento,
          Bitora li tratta solo per farti funzionare il servizio, non li usa per altro, li protegge e li cancella quando
          lo chiedi o quando il servizio termina. Questo accordo è parte dei <Link href="/termini">Termini di servizio</Link>{" "}
          e si accetta con la registrazione del negozio.
        </p>
      }
    >
      <h2>1. Parti e ruoli</h2>
      <ul>
        <li>
          <strong>Titolare del trattamento</strong>: il negozio che usa Fidelity by Bitora, con i dati legali indicati nel
          pannello («Tessera» → «Dati legali»).
        </li>
        <li>
          <strong>Responsabile del trattamento</strong>: {COMPANY.holder} ({COMPANY.brand}), P.IVA {COMPANY.vat},{" "}
          {COMPANY.city}, <a href={`mailto:${COMPANY.privacyEmail}`}>{COMPANY.privacyEmail}</a>.
        </li>
      </ul>

      <h2>2. Oggetto del trattamento</h2>
      <table>
        <tbody>
          <tr>
            <th>Finalità</th>
            <td>Gestione del programma fedeltà del negozio: iscrizione, tessera digitale, timbri, premi, notifiche e messaggi.</td>
          </tr>
          <tr>
            <th>Interessati</th>
            <td>Clienti del negozio iscritti alla tessera; titolari e staff del negozio.</td>
          </tr>
          <tr>
            <th>Dati</th>
            <td>
              Nome, cognome, email; telefono e data di nascita se richiesti dal negozio; timbri, premi, date delle visite;
              consensi; identificativi tecnici dei dispositivi Wallet. Nessuna categoria particolare di dati (art. 9 GDPR).
            </td>
          </tr>
          <tr>
            <th>Durata</th>
            <td>Per tutta la durata dell&apos;abbonamento e del periodo di conservazione indicato al punto 8.</td>
          </tr>
        </tbody>
      </table>

      <h2>3. Istruzioni del titolare</h2>
      <p>
        Bitora tratta i dati solo per fornire il servizio e secondo le istruzioni del negozio, date tramite la configurazione
        e l&apos;uso del pannello o per iscritto. Bitora non usa i dati dei clienti del negozio per scopi propri, non li vende
        e non li comunica ad altri negozi. Se un&apos;istruzione appare contraria alla legge, Bitora lo segnala al negozio.
      </p>

      <h2>4. Riservatezza e sicurezza</h2>
      <p>Bitora adotta misure tecniche e organizzative adeguate (art. 32 GDPR), tra cui:</p>
      <ul>
        <li>connessioni cifrate (HTTPS), password conservate solo come hash, sessioni in cookie protetti;</li>
        <li>separazione logica dei dati per negozio: ogni operazione del pannello è verificata sul negozio e sul ruolo;</li>
        <li>accesso amministrativo all&apos;infrastruttura limitato e autorizzato;</li>
        <li>server nell&apos;Unione europea; backup e aggiornamenti di sicurezza;</li>
        <li>obbligo di riservatezza per chiunque acceda ai dati per conto di Bitora.</li>
      </ul>

      <h2>5. Sub-responsabili</h2>
      <p>
        Il negozio autorizza in via generale Bitora ad avvalersi dei seguenti sub-responsabili, vincolati a obblighi di
        protezione equivalenti. Eventuali nuovi sub-responsabili sono comunicati con almeno 30 giorni di preavviso: il
        negozio può opporsi disdicendo il servizio senza costi.
      </p>
      <table>
        <thead>
          <tr>
            <th>Sub-responsabile</th>
            <th>Attività</th>
            <th>Luogo</th>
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
      <p>I trasferimenti fuori dall&apos;UE avvengono con clausole contrattuali standard o Data Privacy Framework UE-USA.</p>

      <h2>6. Diritti degli interessati</h2>
      <p>
        Il Servizio offre strumenti per rispondere alle richieste dei clienti: modifica del profilo, esportazione dei dati,
        revoca del consenso alle promozioni, uscita dal negozio e cancellazione dell&apos;account, sia dal lato cliente sia
        dal pannello del negozio (esportazione ed eliminazione delle tessere). Se una richiesta arriva a Bitora, Bitora la
        inoltra al negozio senza ritardo e lo assiste nella risposta.
      </p>

      <h2>7. Violazione dei dati</h2>
      <p>
        In caso di violazione dei dati personali che riguardi il negozio, Bitora lo informa senza ingiustificato ritardo e
        comunque entro 48 ore da quando ne viene a conoscenza, con le informazioni disponibili per la notifica al Garante e,
        se necessario, agli interessati.
      </p>

      <h2>8. Fine del trattamento</h2>
      <p>
        Il negozio può esportare i dati dei propri clienti in qualsiasi momento. Alla cancellazione del negozio i dati sono
        eliminati subito; se il negozio resta sospeso o disdetto, sono eliminati dopo{" "}
        {Math.round(RETENTION.inactiveBusinessDays / 30)} mesi. Restano esclusi i dati che la legge obbliga a conservare
        (es. fatturazione) e le copie di backup, sovrascritte nel normale ciclo di rotazione.
      </p>

      <h2>9. Verifiche</h2>
      <p>
        Bitora mette a disposizione del negozio le informazioni necessarie a dimostrare il rispetto di questo accordo e
        consente verifiche ragionevoli, con preavviso e senza compromettere la sicurezza degli altri negozi.
      </p>

      <h2>10. Obblighi del negozio come titolare</h2>
      <ul>
        <li>
          Fornire ai clienti l&apos;informativa: il Servizio ne genera una per ogni negozio, nella pagina di iscrizione, con i
          dati legali inseriti nel pannello.
        </li>
        <li>Chiedere ai clienti solo i dati necessari e usare i messaggi promozionali solo verso chi ha dato il consenso.</li>
        <li>Mantenere aggiornati i propri dati legali e di contatto.</li>
      </ul>
    </LegalPage>
  );
}
