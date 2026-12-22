import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Cookie policy", description: "Fidelity by Bitora usa solo cookie tecnici e statistiche anonime senza cookie.", alternates: { canonical: "/cookie" } };

const cookies = [
  { name: "fb_customer", purpose: "Tiene collegato il cliente a «Le mie tessere»", duration: "12 mesi" },
  { name: "fb_user", purpose: "Tiene collegato al pannello titolari e staff dei negozi", duration: "30 giorni" },
  { name: "fb_active_business", purpose: "Ricorda quale negozio stai gestendo nel pannello", duration: "12 mesi" },
];

export default function CookiePage() {
  return (
    <LegalPage
      title="Cookie policy"
      intro={
        <p>
          <strong>In breve.</strong> Usiamo solo cookie tecnici, indispensabili per restare collegati. Nessun cookie di
          profilazione o pubblicità. Le statistiche di visita sono anonime, senza cookie e su un nostro server: per questo non
          ti chiediamo il consenso con un banner.
        </p>
      }
    >
      <h2>Cookie usati da Fidelity by Bitora</h2>
      <table>
        <thead>
          <tr>
            <th>Nome</th>
            <th>A cosa serve</th>
            <th>Durata</th>
          </tr>
        </thead>
        <tbody>
          {cookies.map((cookie) => (
            <tr key={cookie.name}>
              <td>
                <code>{cookie.name}</code>
              </td>
              <td>{cookie.purpose}</td>
              <td>{cookie.duration}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Sono cookie di prima parte, protetti (non leggibili da script) e usati solo per l&apos;accesso. Uscendo
        dall&apos;account vengono cancellati.
      </p>

      <h2>Statistiche di visita</h2>
      <p>
        Per capire quante persone visitano le pagine usiamo <strong>Umami</strong>, installato su un server di Bitora
        (umami.bitora.it). Non usa cookie né altri identificativi salvati sul dispositivo, non segue le persone tra siti
        diversi e non conserva l&apos;indirizzo IP: raccoglie solo dati aggregati e anonimi (pagina vista, sito di
        provenienza, tipo di dispositivo e browser, paese). Nessun dato viene condiviso con terzi.
      </p>

      <h2>Servizi esterni</h2>
      <ul>
        <li>
          <strong>Pagamenti</strong>: quando un negozio attiva l&apos;abbonamento viene portato sulla pagina di Stripe, che usa
          i propri cookie tecnici e antifrode, secondo la sua informativa.
        </li>
        <li>
          <strong>Protezione anti-bot</strong>: se attiva, la verifica Cloudflare Turnstile sui moduli usa dati tecnici solo per
          distinguere le persone dai programmi automatici.
        </li>
        <li>
          <strong>Mappa nel pannello del negozio</strong>: quando il titolare cerca la posizione del negozio, l&apos;indirizzo
          del negozio viene inviato a OpenStreetMap; aprendo la mappa, il suo browser ne scarica le immagini da OpenStreetMap,
          che riceve l&apos;indirizzo IP. I clienti e i loro dati non sono coinvolti.
        </li>
      </ul>

      <h2>Come gestirli</h2>
      <p>
        Puoi cancellare o bloccare i cookie dalle impostazioni del browser; bloccando quelli tecnici non potrai restare
        collegato. Per il resto vedi l&apos;<Link href="/privacy">Informativa privacy</Link>.
      </p>
    </LegalPage>
  );
}
