"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TurnstileWidget } from "@/components/turnstile-widget";

type Mode = "required" | "optional" | "off";
type Step = "email" | "code" | "profile";

/**
 * Accesso del cliente: email → codice di 6 cifre → (solo la prima volta) dati per la tessera.
 */
export function CustomerLogin({
  slug,
  formToken,
  captchaSiteKey,
  fields,
  accent,
}: {
  slug: string;
  formToken: string;
  captchaSiteKey: string;
  fields: { phone: Mode; birthday: Mode };
  accent: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [signupToken, setSignupToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaReset, setCaptchaReset] = useState(0);

  async function post(path: string, body: unknown) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/c/${slug}/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as Record<string, string | undefined>;
      if (!res.ok) {
        setError(data.error ?? "Qualcosa è andato storto. Riprova.");
        return null;
      }
      return data;
    } catch {
      setError("Connessione non riuscita. Riprova.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function sendCode(event?: React.FormEvent) {
    event?.preventDefault();
    if (captchaSiteKey && !captchaToken) {
      setError("Completa la verifica anti-bot.");
      return;
    }
    const data = await post("code", { email, website: "", formToken, captchaToken: captchaToken ?? "" });
    setCaptchaReset((value) => value + 1);
    setCaptchaToken(null);
    if (!data) return;
    setInfo(`Ti abbiamo mandato un codice a ${email}. Controlla anche lo spam.`);
    setStep("code");
  }

  async function verify(event: React.FormEvent) {
    event.preventDefault();
    const data = await post("verify", { email, code });
    if (!data) return;
    if (data.status === "signup" && data.signupToken) {
      setSignupToken(data.signupToken);
      setInfo("");
      setStep("profile");
      return;
    }
    router.push(`/c/${slug}/tessera`);
    router.refresh();
  }

  async function register(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const data = await post("register", {
      signupToken,
      firstName: form.get("firstName"),
      lastName: form.get("lastName"),
      phone: form.get("phone") ?? "",
      birthday: form.get("birthday") ?? "",
      privacy: form.get("privacy") === "on",
    });
    if (!data) return;
    router.push(`/c/${slug}/tessera?nuova=1`);
    router.refresh();
  }

  const button = { background: accent };

  return (
    <div className="panel space-y-4 text-left">
      {step === "email" ? (
        <form onSubmit={sendCode} className="space-y-4">
          <div>
            <h2 className="text-xl font-medium">Ottieni o apri la tua tessera</h2>
            <p className="text-sm text-muted">Inserisci la tua email: ti mandiamo un codice per accedere, niente password.</p>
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
            <h2 className="text-xl font-medium">Inserisci il codice</h2>
            {info ? <p className="text-sm text-muted">{info}</p> : null}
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
            <h2 className="text-xl font-medium">Ultimo passo</h2>
            <p className="text-sm text-muted">I dati per la tua tessera.</p>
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
          <label className="flex items-start gap-3 text-sm text-muted">
            <input type="checkbox" name="privacy" required className="mt-1 size-4 shrink-0" />
            <span>
              Acconsento al trattamento dei miei dati per la tessera fedeltà e a ricevere notifiche sul Wallet da questa attività.
            </span>
          </label>
          <button type="submit" disabled={busy} className="btn w-full text-white" style={button}>
            {busy ? "Creo la tessera…" : "Crea la mia tessera"}
          </button>
        </form>
      ) : null}

      {error ? <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
    </div>
  );
}
