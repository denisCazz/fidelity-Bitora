import { WalletNotification } from "@/components/phone-scenes";
import { atStamp } from "@/lib/card-design";
import { TRADES } from "@/lib/trades";

const trade = TRADES[0];
const { design } = trade;

const moments = [
  { when: "Primo giorno", what: "Inquadra il QR alla cassa e tu le dai il primo timbro.", text: `TIMBRI: 1/${design.goal}` },
  { when: "Quando passa vicino", what: "La tessera può comparire sul blocco schermo, se hai indicato dove sei.", text: `Sei vicino a ${design.title}: mostra la tua tessera ✨` },
  { when: "Dopo un mese senza visite", what: "Parte da solo l'invito a tornare, con le tue parole. Decidi tu dopo quanti giorni.", text: trade.comeBack },
  { when: "Un martedì vuoto", what: "Scrivi un messaggio dal pannello e lo mandi a tutti in una volta.", text: "Oggi si è liberato un posto alle 17. Chi lo vuole?" },
  { when: "Il suo compleanno", what: "Arrivano i tuoi auguri, anche con un timbro in regalo.", text: "Buon compleanno Giulia! 🎂 Passa a trovarci, abbiamo un pensiero per te." },
  { when: atStamp(design.goal), what: `Torna a ritirare ${design.reward}. E la tessera riparte.`, text: "TIMBRI: Premio pronto 🎁" },
];

/** La storia di una cliente, raccontata dalle notifiche che riceve. */
export function ClientStory() {
  return (
    <section>
      <h2 className="title-section max-w-2xl">Giulia è entrata una volta. Ecco cosa le arriva dopo.</h2>
      <ol className="mt-8 border-t-2 border-brand">
        {moments.map((moment) => (
          <li key={moment.when} className="grid items-center gap-4 border-b border-line py-5 md:grid-cols-[1fr_360px] md:gap-10">
            <div className="md:grid md:grid-cols-[13rem_1fr] md:gap-6">
              <h3 className="text-lg leading-snug font-bold">{moment.when}</h3>
              <p className="mt-1 text-slate-600 md:mt-0">{moment.what}</p>
            </div>
            <WalletNotification trade={trade} text={moment.text} className="border border-line shadow-none" />
          </li>
        ))}
      </ol>
      <p className="mt-4 max-w-3xl text-sm text-muted">
        Esempi su iPhone con Apple Wallet; su Android oggi la tessera si apre dal browser e Google Wallet è in arrivo. Inviti,
        auguri e messaggi arrivano solo a chi ha accettato di riceverli.
      </p>
    </section>
  );
}
