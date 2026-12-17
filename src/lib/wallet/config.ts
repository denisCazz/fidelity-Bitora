import { appUrl } from "@/lib/config";

/**
 * Configurazione Apple Wallet della piattaforma (un solo Pass Type ID per tutte
 * le aziende: le tessere si distinguono per nome, colori e numero di serie).
 * I certificati possono essere PEM (anche con "\n" letterali) o PEM in base64.
 */
function readPem(value: string | undefined) {
  const raw = value?.trim();
  if (!raw) return "";
  if (raw.includes("-----BEGIN")) return raw.replace(/\\n/g, "\n");
  return Buffer.from(raw, "base64").toString("utf8");
}

export function getWalletConfig() {
  const passTypeId = process.env.APPLE_PASS_TYPE_ID?.trim() ?? "";
  const teamId = process.env.APPLE_TEAM_ID?.trim() ?? "";
  const signerCert = readPem(process.env.APPLE_PASS_CERT);
  const signerKey = readPem(process.env.APPLE_PASS_KEY);
  const wwdr = readPem(process.env.APPLE_WWDR_CERT);
  const signerKeyPassphrase = process.env.APPLE_PASS_KEY_PASSPHRASE || undefined;
  const base = appUrl();
  return {
    passTypeId,
    teamId,
    certificates: { wwdr, signerCert, signerKey, signerKeyPassphrase },
    // Apple accetta il web service solo in HTTPS: in locale le tessere non si aggiornano.
    webServiceURL: base.startsWith("https://") ? `${base}/api/wallet` : null,
    configured: Boolean(passTypeId && teamId && signerCert && signerKey && wwdr),
  };
}
