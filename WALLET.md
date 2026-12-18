# Apple Wallet

Tutti i negozi usano lo **stesso certificato Bitora** (un solo Pass Type ID): ogni tessera
porta nome, colori, logo e campi della propria azienda, e sempre la firma «by Bitora».

## 1. Certificato (una volta sola, serve l'account Apple Developer)

1. developer.apple.com → Certificates, IDs & Profiles → Identifiers → **+** →
   *Pass Type IDs* → es. `pass.it.bitora.fidelity`.
2. Apri l'identificativo → **Create Certificate**. Genera la CSR da Accesso Portachiavi
   (Assistente certificato → Richiedi un certificato da un'autorità di certificazione,
   salvata su disco), caricala e scarica `pass.cer`.
3. Doppio clic su `pass.cer`, poi in Accesso Portachiavi esportalo (con la chiave) come
   `pass.p12` con una password.
4. Scarica il certificato intermedio Apple **WWDR G4**:
   https://www.apple.com/certificateauthority/AppleWWDRCAG4.cer
5. Converti in PEM e codifica in base64 (una riga, comoda per Coolify):

```bash
openssl pkcs12 -legacy -in pass.p12 -clcerts -nokeys -out pass-cert.pem
openssl pkcs12 -legacy -in pass.p12 -nocerts -out pass-key.pem   # chiede una passphrase per la chiave
openssl x509 -inform der -in AppleWWDRCAG4.cer -out wwdr.pem
base64 -i pass-cert.pem | tr -d '\n'   # → APPLE_PASS_CERT
base64 -i pass-key.pem | tr -d '\n'    # → APPLE_PASS_KEY
base64 -i wwdr.pem | tr -d '\n'        # → APPLE_WWDR_CERT
```

6. Variabili d'ambiente: `APPLE_PASS_TYPE_ID`, `APPLE_TEAM_ID` (Membership → Team ID),
   le tre sopra e `APPLE_PASS_KEY_PASSPHRASE` (la passphrase della chiave del punto 5).

Non mettere mai `.p12`/`.pem` nel repository.

## Aggiornamenti e notifiche

- Servono `APP_URL` in **https**: Apple chiama `APP_URL/api/wallet/v1/...`. In locale la tessera
  si scarica ma non si aggiorna.
- Il telefono riceve una notifica quando: cambiano i timbri, l'azienda manda un messaggio a tutti,
  scatta l'invito a tornare (se attivato dall'azienda). Cambiando grafica o regole le tessere già
  nel Wallet si aggiornano da sole.
- Il QR sulla tessera apre la scheda del cliente nel pannello del negozio
  (`/dashboard/clienti/<id>`): solo titolari e staff di quel negozio possono aprirla.

# Google Wallet (Android)

> Stato attuale: integrazione pronta e collegata all'account emittente di Bitora, ma il pulsante è
> nascosto ai clienti ("Google Wallet in arrivo") finché Google non concede l'accesso con diritti di
> pubblicazione. Per mostrarlo: su Coolify `GOOGLE_WALLET_PUBLIC=true` e nuovo deploy.

Su Android le tessere vanno in **Google Wallet**. Nella pagina della tessera il cliente trova
«Aggiungi a Google Wallet» (su Android viene mostrato per primo). Anche qui c'è un solo account
Bitora per tutti i negozi: ogni negozio è una "classe" Google con nome, logo, colore e «by Bitora»;
ogni tessera è un "oggetto" con cliente, timbri, QR e la fascia con i timbri.

Aggiornamenti e notifiche su Android:

- **Timbri e premi**: la tessera si aggiorna e Google mostra una notifica (aggiornamento con
  `notifyPreference: NOTIFY_ON_UPDATE`; Google la invia solo per i campi che ammette).
- **Messaggio a tutti** dal pannello: un messaggio `TEXT_AND_NOTIFY` sulla classe del negozio, che
  arriva come notifica a chi ha la tessera.
- **Invito a tornare**: aggiornamento con notifica, come i timbri.
- Cambiando grafica o regole la tessera si aggiorna da sola.

## Attivazione (una volta sola, account Google di Bitora)

1. **Account emittente**: vai sulla [Google Pay & Wallet console](https://pay.google.com/business/console/),
   accedi con l'account Google di Bitora, compila il modulo e accetta i termini.
   Poi «Google Wallet API» → crea l'account emittente. Annota l'**Issuer ID**.
2. **API e chiave**: nella [Google Cloud console](https://console.cloud.google.com) scegli o crea un progetto,
   abilita la [Google Wallet API](https://console.cloud.google.com/apis/library/walletobjects.googleapis.com),
   crea un [service account](https://console.cloud.google.com/iam-admin/serviceaccounts/create) e scarica una
   chiave **JSON** (Keys → Add key → Create new key → JSON).
3. **Autorizza il service account**: nella Google Pay & Wallet console → Users → Invite a user →
   email del service account, livello **Developer**.
4. **Coolify**: aggiungi all'app `GOOGLE_WALLET_ISSUER_ID` e `GOOGLE_WALLET_SERVICE_ACCOUNT`
   (il JSON intero, oppure `base64 -i chiave.json | tr -d '\n'`), poi rifai il deploy.
5. **Pubblicazione**: l'account nasce in **modalità di prova** (Demo Mode): le tessere si possono
   salvare solo dagli account Google con ruolo Admin/Developer o aggiunti come account di test, e
   portano la dicitura «[TEST ONLY]». Per tutti i clienti: completa il **Business Profile** nella
   console e premi **Request publishing access**; Google esamina la richiesta e avvisa via email.

Non mettere mai la chiave JSON nel repository.
