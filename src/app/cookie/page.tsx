import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Cookie policy" };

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
          profilazione, pubblicità o statistiche di terze parti: per questo non ti chiediamo il consenso con un banner.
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
      </ul>

      <h2>Come gestirli</h2>
      <p>
        Puoi cancellare o bloccare i cookie dalle impostazioni del browser; bloccando quelli tecnici non potrai restare
        collegato. Per il resto vedi l&apos;<Link href="/privacy">Informativa privacy</Link>.
      </p>
    </LegalPage>
  );
}
