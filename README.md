# Fidelity by Bitora

Piattaforma multi-azienda per tessere fedeltà digitali su Apple Wallet. Nasce dalla tessera
fedeltà di Desy Nails, resa configurabile da qualsiasi attività.

## Come funziona

1. **L'azienda si registra** (`/registrati`) e configura la tessera in `/dashboard/tessera`:
   nome, logo, colori (con combinazioni pronte), simbolo dei timbri, numero di timbri e premio,
   testo «Come funziona», fino a 6 campi personalizzati (max 2 sul fronte, gli altri sul retro),
   dati chiesti ai clienti (telefono, data di nascita: obbligatori/facoltativi/no), contatti,
   posizione e invito automatico a tornare. L'anteprima si aggiorna in tempo reale.
   **«by Bitora» compare sempre** sulla tessera (fronte e retro), sulle pagine pubbliche e sul poster.
2. Quando ha finito preme **«Pubblica e crea il QR»**: in `/dashboard/qr` trova il poster A4 da
   stampare e appendere in negozio (oppure il QR in PNG/SVG).
3. **Il cliente inquadra il QR** → `/c/<slug-azienda>`: inserisce l'email, riceve un codice di
   6 cifre, accede (la prima volta completa nome/cognome e i dati richiesti) e scarica la tessera
   in Apple Wallet. La tessera resta consultabile anche da browser (`/c/<slug>/tessera`), con il QR
   da mostrare in cassa: va bene anche per chi non ha un iPhone.
4. **In cassa** lo staff inquadra il QR della tessera del cliente: si apre la scheda nel pannello
   con il pulsante «Aggiungi timbro». Il Wallet del cliente si aggiorna con una notifica.
5. Dal pannello `/dashboard/clienti`: elenco clienti, timbri +/−, premio consegnato, notifica a
   tutti i clienti.

## Database unico

Un solo database MySQL per tutte le aziende (`sql/001_schema.sql`):

| Tabella | Contenuto |
| --- | --- |
| `businesses` | aziende: account, slug, stato (bozza/pubblicata), design JSON, logo |
| `loyalty_cards` | tessere dei clienti, sempre con `business_id` (email unica per azienda) |
| `loyalty_stamps` | storico timbri/premi, con `business_id` |
| `login_codes` | codici di accesso via email dei clienti, per azienda |
| `wallet_registrations` | telefoni registrati per gli aggiornamenti Apple Wallet |

Ogni query del pannello filtra per l'azienda collegata: un'azienda non vede né modifica tessere
di altre (anche se ne conosce l'id o ne inquadra il QR). Lo stesso cliente può avere tessere di
più aziende: sono righe distinte, ognuna con la sua sessione.

Le migrazioni in `sql/` si applicano da sole all'avvio del container (`[migrazioni]` nei log);
in locale `npm run db:apply`. Per modificare il database aggiungere un nuovo file numerato.

## Sviluppo

```bash
cp .env.example .env.local   # DATABASE_URL e AUTH_SECRET bastano per iniziare
npm install
npm run db:apply
npm run dev
```

Senza `RESEND_API_KEY`, in sviluppo il codice di accesso del cliente viene scritto nei log del
server. Senza certificati Apple la tessera funziona da browser ma il pulsante Wallet è nascosto.

## Deploy (Coolify)

Dockerfile pronto (Next.js standalone, Node 22). Variabili in `.env.example`; certificati Apple
in `WALLET.md`. `APP_URL` deve essere l'URL https pubblico: è quello stampato nei QR.

## Stack

Next.js 16 (App Router), React 19, Tailwind 4, Drizzle ORM + MySQL, passkit-generator,
Resend, Cloudflare Turnstile.
