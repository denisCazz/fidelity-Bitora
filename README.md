# Fidelity by Bitora

Piattaforma multi-azienda per tessere fedeltà digitali su Apple Wallet. Nasce dalla tessera
fedeltà di Desy Nails, resa configurabile da qualsiasi attività.

## Come funziona

1. **Il titolare si registra** (`/registrati`: nome attività, suo nome, email, password) e
   configura la tessera in `/dashboard/tessera`: nome, logo, colori (con combinazioni pronte),
   simbolo dei timbri, numero di timbri e premio, testo «Come funziona», fino a 6 campi
   personalizzati (max 2 sul fronte), dati chiesti ai clienti (telefono, data di nascita:
   obbligatori/facoltativi/no), contatti, posizione e invito automatico a tornare. L'anteprima si
   aggiorna in tempo reale. **«by Bitora» compare sempre** sulla tessera (fronte e retro), sulle
   pagine pubbliche e sul poster.
2. Quando ha finito preme **«Pubblica e crea il QR»**: in `/dashboard/qr` trova il poster A4 da
   appendere in negozio (oppure il QR in PNG/SVG).
3. **Il cliente inquadra il QR** → `/c/<slug>`: accede con l'email (codice di 6 cifre, niente
   password). La prima volta crea il suo **account Bitora** (nome, cognome e i dati che il negozio
   chiede) e la tessera viene aggiunta subito. Se ha già l'account, in un altro negozio basta un
   tocco su «Aggiungi la tessera» (più gli eventuali dati che quel negozio chiede e il profilo non ha).
4. **Le mie tessere** (`/tessere`): il cliente vede tutte le sue tessere di tutti i negozi, apre
   quella che serve (QR da mostrare in cassa, pulsante Apple Wallet) e modifica il profilo. Un
   cambio di nome si aggiorna su tutte le tessere nel Wallet.
5. **In cassa** chi è di turno inquadra il QR della tessera: si apre la scheda del cliente nel
   pannello con «Aggiungi timbro». Il Wallet del cliente si aggiorna con una notifica.

## Negozi, titolari e staff

- Una persona ha **un solo account** e può gestire **più negozi** (es. una catena o più sedi):
  li cambia dal menu in alto o ne crea di nuovi (`/dashboard/nuovo`).
- Ruoli per negozio:
  - **Titolare**: tessera, QR, clienti, messaggi a tutti, staff;
  - **Cassa**: elenco clienti, timbri e premi (niente modifiche alla tessera, eliminazioni o messaggi).
- Il titolare invita le persone da `/dashboard/team`: chi ha già un account viene aggiunto
  subito, gli altri ricevono un link d'invito (7 giorni) per creare l'account. Senza email
  configurata il pannello mostra il link da girare a mano.
- Il QR di una tessera funziona per chiunque sia membro di quel negozio, anche se nel pannello
  ha aperto un altro dei suoi negozi. Chi non è membro riceve «non trovato».
- Lo storico dei timbri registra chi li ha dati.

## Database unico

Un solo database MySQL (`sql/001_schema.sql`):

```
users ── business_members (owner | staff) ── businesses
customers ── loyalty_cards (una per cliente e negozio) ── businesses
```

| Tabella | Contenuto |
| --- | --- |
| `users` | persone che usano il pannello |
| `businesses` | negozi: slug, stato (bozza/pubblicato), design JSON, logo, ultimo messaggio |
| `business_members` / `business_invites` | chi gestisce quale negozio, con che ruolo; inviti in attesa |
| `customers` | account cliente unico (email, nome, telefono, data di nascita) |
| `loyalty_cards` | tessera di un cliente in un negozio: timbri, premi, consenso dato a quel negozio |
| `loyalty_stamps` | storico timbri/premi, con negozio e utente |
| `login_codes` | codici di accesso via email dei clienti |
| `wallet_registrations` | telefoni registrati per gli aggiornamenti Apple Wallet |

Ogni negozio vede solo i clienti che hanno la sua tessera, e ogni operazione del pannello è
filtrata per negozio e verificata sui membri. Il consenso al trattamento dei dati è dato a ogni
negozio quando il cliente ne aggiunge la tessera.

Le migrazioni in `sql/` si applicano da sole all'avvio del container (`[migrazioni]` nei log);
in locale `npm run db:apply`. Per modificare il database aggiungere un nuovo file numerato.

## Abbonamenti (Stripe)

14 giorni di prova gratuita, poi 14,90 €/mese o 149 €/anno per negozio. Il titolare attiva l'abbonamento da
**Pannello → Abbonamento** (Stripe Checkout) e gestisce carta, fatture e disdetta dal portale
clienti di Stripe. Su Coolify basta `STRIPE_SECRET_KEY`: all'avvio l'app crea il webhook e configura
il portale (vedi `src/lib/stripe-setup.ts`); lo stato è visibile nel pannello `/admin`.
Il titolare riceve un'email 3 giorni prima della fine della prova, alla scadenza e dopo una settimana, e
una 30 giorni prima della cancellazione dei dati (`src/lib/notices.ts`). A prova scaduta il negozio è sospeso (niente iscrizioni, timbri e messaggi) finché non rinnova.

## Sviluppo

```bash
cp .env.example .env.local   # DATABASE_URL e AUTH_SECRET bastano per iniziare
npm install
npm run db:apply
npm run dev
```

I test (`npm test`) vogliono un MySQL 8 con un database che finisce in `_test`, **svuotato a ogni
esecuzione**: `TEST_DATABASE_URL=mysql://root@127.0.0.1:3306/fidelity_test`. Su GitHub girano a ogni pull request.

Senza `RESEND_API_KEY`, in sviluppo il codice di accesso del cliente e i link d'invito vengono
scritti nei log del server. Senza certificati Apple la tessera funziona da browser ma il pulsante Wallet è nascosto.

## Deploy (Coolify)

Dockerfile pronto (Next.js standalone, Node 22). Variabili in `.env.example`; certificati Apple
in `WALLET.md` (Apple e Google). `APP_URL` deve essere l'URL https pubblico: è quello stampato nei QR.

`/api/health` risponde 200 se database e migrazioni sono a posto, altrimenti 503. Il Dockerfile ha un
controllo che blocca il deploy se una migrazione non è stata applicata.

## Stack

Next.js 16 (App Router), React 19, Tailwind 4, Drizzle ORM + MySQL, passkit-generator (Apple
Wallet), Google Wallet REST API, Resend, Cloudflare Turnstile, Leaflet con OpenStreetMap e Nominatim
(posizione del negozio dall'indirizzo, `src/lib/geocode.ts`; nessuna chiave).
