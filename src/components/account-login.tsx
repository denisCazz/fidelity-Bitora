"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TurnstileWidget } from "@/components/turnstile-widget";

type Mode = "required" | "optional" | "off";
type Step = "email" | "code" | "profile";

export type JoinTarget = { slug: string; businessName: string; fields: { phone: Mode; birthday: Mode } };

async function postJson(path: string, body: unknown) {
  try {
    const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = (await res.json().catch(() => ({}))) as Record<string, string | undefined>;
    return res.ok ? { data, error: "" } : { data: null, error: data.error ?? "Qualcosa è andato storto. Riprova." };
  } catch {
    return { data: null, error: "Connessione non riuscita. Riprova." };
  }
}

export { postJson };

/**
 * Accesso all'account cliente Bitora: email → codice di 6 cifre → (solo la prima
 * volta) profilo. Con `join` il cliente, appena entrato, aggiunge anche la tessera
 * del negozio da cui arriva.
 */
export function AccountLogin({
  formToken,
  captchaSiteKey,
  join,
  accent = "#0369a1",
  intent = "login",
}: {
  formToken: string;
  captchaSiteKey: string;
  join?: JoinTarget;
  accent?: string;
  /** «signup» cambia solo i testi: il percorso è lo stesso. */
  intent?: "login" | "signup";
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [signupToken, setSignupToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaReset, setCaptchaReset] = useState(0);

  async function run(path: string, body: unknown) {
    setBusy(true);
    setError("");
    const result = await postJson(path, body);
    setBusy(false);
    if (result.error) setError(result.error);
    return result.data;
  }

  async function sendCode(event: React.FormEvent) {
    event.preventDefault();
    if (captchaSiteKey && !captchaToken) {
      setError("Completa la verifica anti-bot.");
      return;
    }
    const data = await run("/api/account/code", {
      email,
      website: "",
      formToken,
      captchaToken: captchaToken ?? "",
      businessName: join?.businessName ?? "",
    });
    setCaptchaReset((value) => value + 1);
    setCaptchaToken(null);
    if (data) setStep("code");
  }

  async function verify(event: React.FormEvent) {
    event.preventDefault();
    const data = await run("/api/account/verify", { email, code });
    if (!data) return;
    if (data.status === "signup" && data.signupToken) {
      setSignupToken(data.signupToken);
      setStep("profile");
      return;
    }
    // Account esistente: la pagina mostra le tessere (o il pulsante per aggiungere quella del negozio).
    router.refresh();
  }

  async function register(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const phone = String(form.get("phone") ?? "");
    const birthday = String(form.get("birthday") ?? "");
    const created = await run("/api/account/register", {
      signupToken,
      firstName: form.get("firstName"),
      lastName: form.get("lastName"),
      phone,
      birthday,
    });
    if (!created) return;
    if (join) {
      const joined = await run(`/api/c/${join.slug}/join`, {
        phone,
        birthday,
        privacy: form.get("privacy") === "on",
        marketing: form.get("marketing") === "on",
      });
      if (!joined) {
        router.refresh();
        return;
      }
      router.push(`/c/${join.slug}/tessera?nuova=1`);
    }
    router.refresh();
  }

  const button = { background: accent };
  const fields = join?.fields ?? { phone: "optional" as Mode, birthday: "off" as Mode };

  return (
    <div className="panel space-y-4 text-left">
      {step === "email" ? (
        <form onSubmit={sendCode} className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold">{join ? "Ottieni o apri la tua tessera" : intent === "signup" ? "Parti dalla tua email" : "Accedi alle tue tessere"}</h2>
            <p className="text-sm text-muted">
              Inserisci la tua email: ti mandiamo un codice, niente password. Con la stessa email ritrovi le
              tessere di tutti i negozi Bitora.
            </p>
          </div>
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@email.it" className="input" />
          {captchaSiteKey ? (
            <TurnstileWidget siteKey={captchaSiteKey} action="customer-code" resetKey={captchaReset} onTokenChange={setCaptchaToken} />
          ) : null}
          <button type="submit" disabled={busy} className="btn w-full text-white" style={button}>
            {busy ? "Invio…" : "Mandami il codice"}
          </button>
        </form>
      ) : null}

      {step === "code" ? (
        <form onSubmit={verify} className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold">Inserisci il codice</h2>
            <p className="text-sm text-muted">L&apos;abbiamo mandato a {email}. Controlla anche lo spam.</p>
          </div>
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            className="input text-center text-2xl tracking-[0.5em]"
            placeholder="••••••"
          />
          <button type="submit" disabled={busy || code.length !== 6} className="btn w-full text-white" style={button}>
            {busy ? "Verifico…" : "Accedi"}
          </button>
          <button type="button" onClick={() => { setStep("email"); setCode(""); }} className="w-full text-sm text-muted underline">
            Cambia email o chiedi un nuovo codice
          </button>
        </form>
      ) : null}

      {step === "profile" ? (
        <form onSubmit={register} className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold">Crea il tuo account</h2>
            <p className="text-sm text-muted">Lo usi per tutte le tessere: i dati non vanno reinseriti nei prossimi negozi.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input name="firstName" required minLength={2} maxLength={60} autoComplete="given-name" placeholder="Nome" className="input" />
            <input name="lastName" required minLength={2} maxLength={60} autoComplete="family-name" placeholder="Cognome" className="input" />
          </div>
          {fields.phone !== "off" ? (
            <input name="phone" type="tel" required={fields.phone === "required"} maxLength={32} autoComplete="tel" placeholder={`Telefono${fields.phone === "optional" ? " (facoltativo)" : ""}`} className="input" />
          ) : null}
          {fields.birthday !== "off" ? (
            <label className="block">
              <span className="mb-1 block text-sm text-muted">Data di nascita{fields.birthday === "optional" ? " (facoltativa)" : ""}</span>
              <input name="birthday" type="date" required={fields.birthday === "required"} className="input" />
            </label>
          ) : null}
          {join ? (
            <>
              <label className="flex items-start gap-3 text-sm text-muted">
                <input type="checkbox" name="privacy" required className="mt-1 size-4 shrink-0" />
                <span>
                  Ho letto l&apos;
                  <a href={`/c/${join.slug}/privacy`} target="_blank" className="text-cta underline">
                    informativa privacy di {join.businessName}
                  </a>{" "}
                  e accetto il regolamento della tessera.
                </span>
              </label>
              <label className="flex items-start gap-3 text-sm text-muted">
                <input type="checkbox" name="marketing" className="mt-1 size-4 shrink-0" />
                <span>
                  <strong className="font-medium text-slate-700">Facoltativo:</strong> voglio ricevere novità e promozioni di{" "}
                  {join.businessName} sul telefono. Puoi cambiare idea quando vuoi.
                </span>
              </label>
            </>
          ) : null}
          <p className="text-xs text-muted">
            Creando l&apos;account accetti le <a href="/termini" target="_blank" className="underline">condizioni d&apos;uso</a> e
            confermi di aver letto l&apos;<a href="/privacy" target="_blank" className="underline">informativa privacy di Bitora</a>.
            Riservato a chi ha almeno 14 anni.
          </p>
          <button type="submit" disabled={busy} className="btn w-full text-white" style={button}>
            {busy ? "Attendi…" : join ? "Crea la mia tessera" : "Crea account"}
          </button>
        </form>
      ) : null}

      {error ? <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
    </div>
  );
}
