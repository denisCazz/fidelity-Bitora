import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { PRICE_LABEL, TRIAL_DAYS, VAT_NOTE, YEARLY_LABEL } from "@/lib/billing";
import { COMPANY, RETENTION } from "@/lib/legal";

export const metadata: Metadata = { title: "Termini di servizio", description: "Prova gratuita, prezzi, rinnovo, disdetta e condizioni d'uso di Fidelity by Bitora per negozi e clienti.", alternates: { canonical: "/termini" } };

export default function TermsPage() {
  const months = Math.round(RETENTION.inactiveBusinessDays / 30);
  return (
    <LegalPage
      title="Termini di servizio"
      intro={
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Prova gratuita di {TRIAL_DAYS} giorni</strong>, senza carta. Alla fine, se non attivi l&apos;abbonamento,
            il negozio si sospende: nessun addebito.
          </li>
          <li>
            <strong>{PRICE_LABEL} al mese o {YEARLY_LABEL} all&apos;anno per negozio, {VAT_NOTE}</strong>, con rinnovo automatico.
          </li>
          <li>
            <strong>Disdici quando vuoi</strong> dal pannello, con un clic: resta attivo fino alla fine del periodo già pagato,
            poi non paghi più nulla. Nessun vincolo, nessuna penale.
          </li>
          <li>
            <strong>I dati dei clienti sono del negozio</strong>: puoi esportarli e cancellarli quando vuoi.
          </li>
        </ul>
      }
    >
      <h2>1. Chi siamo e cosa offriamo</h2>
      <p>
        Fidelity by Bitora (il «Servizio») è una piattaforma di {COMPANY.holder} ({COMPANY.brand}), P.IVA {COMPANY.vat},{" "}
        {COMPANY.city}, contattabile a <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>. Il Servizio permette alle
        attività (i «Negozi») di creare una tessera fedeltà digitale, farla scaricare ai propri clienti tramite QR, gestire
        timbri, premi e messaggi. I clienti finali usano il Servizio gratuitamente.
      </p>

      <h2>2. Per i negozi</h2>
      <h3>2.1 Account e staff</h3>
      <p>
        Il Servizio è riservato a imprese e professionisti. Chi registra un negozio dichiara di agire per la propria attività
        e di avere il potere di farlo. Il titolare è responsabile delle persone che invita nello staff e della riservatezza
        delle proprie credenziali.
      </p>
      <h3>2.2 Prova gratuita</h3>
      <p>
        Ogni nuovo negozio ha {TRIAL_DAYS} giorni di prova gratuita, senza obbligo di acquisto né carta di pagamento. Al
        termine della prova, se l&apos;abbonamento non è stato attivato, il negozio viene sospeso (vedi punto 2.6).
      </p>
      <h3>2.3 Prezzo e pagamento</h3>
      <p>
        Per ciascun negozio puoi scegliere l&apos;abbonamento mensile a {PRICE_LABEL} al mese o quello annuale a {YEARLY_LABEL} all&apos;anno. I prezzi sono IVA inclusa: sono l&apos;importo totale che paghi, senza costi aggiuntivi. I negozi registrati prima di un aumento mantengono il prezzo indicato nel pannello. Il pagamento avviene in anticipo, per ogni periodo, tramite
        Stripe; ricevute e fatture sono disponibili nella sezione «Gestisci pagamento e fatture». Se attivi l&apos;abbonamento
        durante la prova, il primo addebito avviene alla fine della prova. Eventuali variazioni di prezzo sono comunicate con
        almeno 30 giorni di preavviso e valgono dal rinnovo successivo; puoi disdire prima che entrino in vigore.
      </p>
      <h3>2.4 Rinnovo e disdetta</h3>
      <ul>
        <li>L&apos;abbonamento si rinnova automaticamente alla fine di ogni periodo: ogni mese per il mensile, ogni anno per l&apos;annuale.</li>
        <li>
          Puoi disdirlo in qualsiasi momento dal pannello → «Abbonamento e dati» → «Disdici l&apos;abbonamento». La disdetta ha
          effetto alla fine del periodo già pagato (mese o anno): fino ad allora il negozio funziona normalmente, poi viene sospeso e non
          ci sono altri addebiti.
        </li>
        <li>Fino alla fine del periodo puoi annullare la disdetta con un clic.</li>
        <li>
          Non sono previsti rimborsi per frazioni di periodo già pagate, anche per l&apos;annuale, salvo i casi previsti dalla legge o un nostro
          disservizio grave e prolungato.
        </li>
      </ul>
      <h3>2.5 Mancato pagamento</h3>
      <p>
        Se un pagamento non va a buon fine, Stripe ritenta l&apos;addebito e ti avvisa. Il negozio resta attivo per 7 giorni
        dalla scadenza; poi viene sospeso fino al pagamento.
      </p>
      <h3>2.6 Sospensione e cancellazione dei dati</h3>
      <p>
        Un negozio sospeso non accetta nuove iscrizioni, timbri e messaggi; le tessere già emesse restano nei telefoni dei
        clienti e tornano attive, con tutti i timbri, appena l&apos;abbonamento viene riattivato. I dati di un negozio sospeso
        o disdetto sono conservati per {months} mesi, poi cancellati definitivamente. Il titolare può esportare i clienti e
        cancellare il negozio in qualsiasi momento dal pannello.
      </p>
      <h3>2.7 Obblighi del negozio</h3>
      <ul>
        <li>
          Inserire dati legali veri e aggiornati: compaiono ai clienti come titolare del trattamento dei dati della tessera.
        </li>
        <li>
          Rispettare la normativa privacy verso i propri clienti, come titolare del trattamento, secondo l&apos;
          <Link href="/dpa">Accordo sul trattamento dei dati</Link>, che è parte di questi termini.
        </li>
        <li>
          Onorare i premi e le condizioni che pubblica sulla tessera; inviare messaggi promozionali solo nei modi previsti
          dal Servizio (che li consegna soltanto a chi ha dato il consenso).
        </li>
        <li>
          Non usare il Servizio per contenuti illeciti, ingannevoli o offensivi, per spam o per attività che danneggino il
          Servizio o altri utenti.
        </li>
      </ul>
      <p>
        In caso di violazioni gravi possiamo sospendere il negozio, dopo averlo comunicato quando possibile.
      </p>

      <h2>3. Per i clienti</h2>
      <ul>
        <li>
          L&apos;account cliente è gratuito e serve a conservare le tessere dei negozi a cui ti iscrivi. È riservato a persone
          con almeno 14 anni.
        </li>
        <li>
          Premi, timbri e condizioni di ogni tessera sono decisi e garantiti dal singolo negozio, non da Bitora: per
          contestazioni rivolgiti al negozio.
        </li>
        <li>
          Puoi uscire da un negozio o cancellare l&apos;account quando vuoi, da «Le mie tessere». Se un negozio cessa il
          servizio, la sua tessera smette di funzionare.
        </li>
      </ul>

      <h2>4. Disponibilità del Servizio</h2>
      <p>
        Facciamo il possibile perché il Servizio sia sempre disponibile e sicuro, ma possono esserci interruzioni per
        manutenzione o cause esterne. Apple Wallet, Google Wallet, Stripe e l&apos;invio delle email dipendono da fornitori
        terzi, che possono modificare o sospendere i loro servizi. Il Servizio può evolvere nel tempo; le modifiche
        sostanziali che riducono le funzioni sono comunicate in anticipo.
      </p>

      <h2>5. Responsabilità</h2>
      <p>
        Nei limiti consentiti dalla legge, Bitora non risponde di danni indiretti (ad esempio mancato guadagno o perdita di
        clientela) e la sua responsabilità complessiva verso un negozio è limitata agli importi da questo pagati nei 12 mesi
        precedenti il fatto. Queste limitazioni non valgono in caso di dolo o colpa grave, né dove la legge non le consente.
      </p>

      <h2>6. Modifiche ai termini</h2>
      <p>
        Possiamo aggiornare questi termini. Le modifiche rilevanti sono comunicate ai negozi almeno 30 giorni prima, nel
        pannello o via email, e richiedono una nuova accettazione al primo accesso; se non le accetti puoi disdire senza
        costi.
      </p>

      <h2>7. Legge e foro</h2>
      <p>
        Si applica la legge italiana. Per le controversie con i negozi è competente in via esclusiva il Foro di Torino. Per i
        clienti che agiscono come consumatori resta competente il foro del loro luogo di residenza o domicilio, come previsto
        dal Codice del consumo.
      </p>

      <h2>8. Contatti</h2>
      <p>
        Per domande sui termini o sull&apos;abbonamento: <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a> ·{" "}
        {COMPANY.phone}.
      </p>
    </LegalPage>
  );
}
