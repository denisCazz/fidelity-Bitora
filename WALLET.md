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
