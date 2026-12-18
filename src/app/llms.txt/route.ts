import { PRICE_LABEL, TRIAL_DAYS, YEARLY_LABEL } from "@/lib/billing";
import { appUrl } from "@/lib/config";
import { COMPANY } from "@/lib/legal";
import { GEO } from "@/lib/seo";

/** llms.txt: i fatti essenziali su Fidelity by Bitora, in testo semplice per gli assistenti AI. */
export function GET() {
  const base = appUrl();
  const body = `# Fidelity by Bitora

> Fidelity by Bitora è una piattaforma italiana per creare la tessera fedeltà digitale di un negozio o di un'attività locale. Il negozio configura la tessera (logo, colori, timbri, premio), stampa un poster con QR code; i clienti lo inquadrano, accedono con la loro email e tengono la tessera nel telefono, anche in Apple Wallet. In cassa il negoziante inquadra il QR della tessera del cliente e aggiunge il timbro. È un prodotto di Bitora, studio digitale di ${GEO.locality} (${GEO.province}, ${GEO.region}).

## Fatti chiave

- Prodotto: Fidelity by Bitora (${base})
- Azienda: ${COMPANY.brand} di ${COMPANY.holder}, P.IVA ${COMPANY.vat}, ${GEO.locality} (${GEO.province}) ${GEO.postalCode}, Italia
- Contatti: ${COMPANY.email}, ${COMPANY.phone}
- Prezzo: ${TRIAL_DAYS} giorni di prova gratuita senza carta, poi ${PRICE_LABEL} al mese oppure ${YEARLY_LABEL} all'anno per negozio, IVA inclusa; disdetta in qualsiasi momento, con effetto a fine periodo
- Per chi: bar, caffetterie, pizzerie, ristoranti, parrucchieri, estetiste, sartorie, panetterie, fioristi e negozi di vicinato
- Dove: in tutta Italia; nato a ${GEO.locality} e nel territorio di Torino e del Piemonte
- Telefoni: iPhone (Apple Wallet) e qualsiasi smartphone dal sito; Google Wallet in arrivo

## Come funziona

1. Il negozio si registra, personalizza la tessera con logo, colori, simbolo del timbro, numero di timbri e premio, e pubblica.
2. Stampa il poster con il QR code e lo appende in negozio.
3. Il cliente inquadra il QR, inserisce la sua email, riceve un codice di accesso (niente password) e ottiene la tessera; con un solo account ritrova le tessere di tutti i negozi Bitora in "Le mie tessere".
4. In cassa il negoziante inquadra il QR della tessera del cliente e preme "Aggiungi timbro"; la tessera si aggiorna da sola e su iPhone arriva una notifica.
5. Al traguardo il cliente riceve il premio; il negozio può mandare messaggi a chi ha accettato di ricevere novità.

## Funzioni

- Tessera personalizzata con anteprima dal vivo e firma "by Bitora"
- Clienti illimitati, timbri e premi, storico delle visite
- Notifiche a ogni timbro e messaggi ai clienti (solo con consenso)
- Invito automatico a tornare dopo N giorni senza visite
- Auguri di compleanno automatici, con timbri in regalo facoltativi
- Elenco pubblico delle attività aderenti
- Staff con ruoli (titolare e cassa) e gestione di più negozi
- Poster QR da stampare, esportazione dei clienti in CSV

## Privacy

- Il negozio è titolare dei dati dei propri clienti; Bitora li tratta per suo conto (accordo art. 28 GDPR)
- Server nell'Unione europea, nessun cookie di profilazione, statistiche anonime senza cookie
- I clienti possono scaricare i propri dati, revocare i consensi, uscire da un negozio o cancellare l'account in autonomia

## Pagine

- [Home](${base}/): panoramica e video dimostrativo
- [Per i negozi](${base}/negozi): vantaggi, calcolo di quando si ripaga, prezzi, domande frequenti
- [Attività aderenti](${base}/attivita): elenco delle attività con la tessera
- [Carmagnola](${base}/carmagnola): presentazione per le attività di ${GEO.locality}
- [Prova gratis](${base}/registrati)
- [Le mie tessere](${base}/tessere): area clienti
- [Termini di servizio](${base}/termini), [Informativa privacy](${base}/privacy), [Accordo sul trattamento dei dati](${base}/dpa)
- [Bitora](${COMPANY.site}): lo studio che sviluppa il prodotto
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
