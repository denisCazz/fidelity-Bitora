import { Resend } from "resend";

let client: Resend | null | undefined;

/** Pulsante delle email. */
const button = (url: string, label: string, color = "#0369a1") =>
  `<a href="${esc(url)}" style="display:inline-block;background:${color};color:#fff;text-decoration:none;padding:12px 22px;border-radius:12px;">${esc(label)}</a>`;

export const emailConfigured = () => getResend() !== null;

function getResend() {
  if (client === undefined) {
    const key = process.env.RESEND_API_KEY?.trim();
    client = key ? new Resend(key) : null;
  }
  return client;
}

const from = () => process.env.EMAIL_FROM || "Bitora Fidelity <fidelity@bitora.it>";

export function esc(value: string) {
  return value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

function wrap(businessName: string, title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#f1f5f9;padding:32px 16px;font-family:Helvetica,Arial,sans-serif;color:#0f172a;">
  <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:16px;padding:28px;">
    <p style="margin:0 0 4px;font-size:13px;color:#64748b;">${esc(businessName)}</p>
    <h1 style="margin:0 0 16px;font-size:22px;">${esc(title)}</h1>
    ${body}
  </div>
  <p style="text-align:center;font-size:12px;color:#94a3b8;margin-top:16px;">Tessere fedeltà digitali by Bitora · bitora.it</p>
</body></html>`;
}

async function send(to: string, subject: string, html: string, label: string) {
  const resend = getResend();
  if (!resend) {
    console.info(`[email] RESEND_API_KEY assente: ${label} non inviata a ${to}`);
    return { sent: false };
  }
  const { error } = await resend.emails.send({ from: from(), to: [to], subject, html });
  if (error) console.error("[email]", label, error.message);
  return { sent: !error };
}

export async function sendLoginCodeEmail(input: { to: string; code: string; businessName: string }) {
  if (!getResend() && process.env.NODE_ENV !== "production") {
    console.info(`[email] codice di accesso per ${input.to} (${input.businessName}): ${input.code}`);
  }
  const html = wrap(
    input.businessName,
    "Il tuo codice di accesso",
    `<p>Usa questo codice per aprire la tua tessera fedeltà:</p>
     <p style="font-size:34px;letter-spacing:8px;font-weight:bold;margin:20px 0;">${esc(input.code)}</p>
     <p style="font-size:13px;color:#64748b;">Il codice scade tra 10 minuti. Se non l'hai chiesto tu, ignora questa email.</p>`,
  );
  return send(input.to, `${input.code} è il tuo codice · ${input.businessName}`, html, "codice di accesso");
}

export async function sendCardEmail(input: {
  to: string;
  firstName: string;
  businessName: string;
  cardUrl: string;
  /** Assenti se quel Wallet non è attivo sulla piattaforma. */
  appleUrl: string | null;
  googleUrl: string | null;
}) {
  const wallets = [
    ...(input.appleUrl ? [`<p style="margin:20px 0;">Su iPhone:<br>${button(input.appleUrl, "Aggiungi a Apple Wallet", "#000")}</p>`] : []),
    ...(input.googleUrl ? [`<p style="margin:20px 0;">Su Android:<br>${button(input.googleUrl, "Aggiungi a Google Wallet", "#000")}</p>`] : []),
  ];
  const html = wrap(
    input.businessName,
    "La tua tessera fedeltà",
    `<p>Ciao ${esc(input.firstName)}, ecco la tua tessera fedeltà ${esc(input.businessName)}.</p>
     ${wallets.length > 0 ? `<p>Aprendo questa email dal telefono puoi salvarla nel Wallet:</p>${wallets.join("")}` : ""}
     <p>Puoi ${wallets.length > 0 ? "anche " : ""}aprirla dal browser quando vuoi: <a href="${esc(input.cardUrl)}">${esc(input.cardUrl)}</a></p>`,
  );
  return send(input.to, `La tua tessera ${input.businessName}`, html, "tessera");
}

export async function sendPasswordResetEmail(input: { to: string; url: string }) {
  if (!getResend() && process.env.NODE_ENV !== "production") {
    console.info(`[email] nuova password per ${input.to}: ${input.url}`);
  }
  const html = wrap(
    "Fidelity by Bitora",
    "Scegli una nuova password",
    `<p>Hai chiesto di cambiare la password del pannello della tua attività.</p>
     <p style="margin:24px 0;"><a href="${esc(input.url)}" style="display:inline-block;background:#0369a1;color:#fff;text-decoration:none;padding:12px 22px;border-radius:12px;">Scegli la nuova password</a></p>
     <p style="font-size:13px;color:#64748b;">Il link vale un'ora e si usa una volta sola. Se non l'hai chiesto tu, ignora questa email: la password resta quella di prima.</p>`,
  );
  return send(input.to, "Nuova password per Fidelity", html, "nuova password");
}

/** Avviso di servizio al titolare (fine della prova, cancellazione dei dati). */
export async function sendOwnerNoticeEmail(input: {
  to: string;
  businessName: string;
  subject: string;
  title: string;
  paragraphs: string[];
  action: string;
  url: string;
}) {
  const html = wrap(
    input.businessName,
    input.title,
    `${input.paragraphs.map((text) => `<p>${esc(text)}</p>`).join("")}
     <p style="margin:24px 0;">${button(input.url, input.action)}</p>
     <p style="font-size:13px;color:#64748b;">Ricevi questa email perché sei titolare di ${esc(input.businessName)} su Fidelity.</p>`,
  );
  return send(input.to, input.subject, html, "avviso al titolare");
}

export async function sendInviteEmail(input: {
  to: string;
  businessName: string;
  inviterName: string;
  role: "owner" | "staff";
  url: string;
}) {
  if (!getResend() && process.env.NODE_ENV !== "production") {
    console.info(`[email] invito per ${input.to} (${input.businessName}): ${input.url}`);
  }
  const roleText = input.role === "owner" ? "come titolare" : "per dare timbri e premi in cassa";
  const html = wrap(
    input.businessName,
    "Sei stato invitato",
    `<p>${esc(input.inviterName)} ti ha invitato a gestire la tessera fedeltà di ${esc(input.businessName)} ${roleText}.</p>
     <p style="margin:24px 0;"><a href="${esc(input.url)}" style="display:inline-block;background:#0369a1;color:#fff;text-decoration:none;padding:12px 22px;border-radius:12px;">Accetta l'invito</a></p>
     <p style="font-size:13px;color:#64748b;">L'invito scade tra 7 giorni.</p>`,
  );
  return send(input.to, `Invito a gestire ${input.businessName}`, html, "invito");
}
