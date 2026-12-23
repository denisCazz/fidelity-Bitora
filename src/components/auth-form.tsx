"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TurnstileWidget } from "@/components/turnstile-widget";
import { CF_NAME_ERROR, TAX_ID_ERROR, cfMatchesName, parseTaxId } from "@/lib/tax-id";

export function AuthForm({
  mode,
  formToken = "",
  captchaSiteKey = "",
  redirectTo = "/dashboard",
}: {
  mode: "login" | "register";
  formToken?: string;
  captchaSiteKey?: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaReset, setCaptchaReset] = useState(0);
  const isRegister = mode === "register";

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isRegister && captchaSiteKey && !captchaToken) {
      setError("Completa la verifica anti-bot.");
      return;
    }
    const form = new FormData(event.currentTarget);
    if (isRegister) {
      const taxId = parseTaxId(String(form.get("taxId") ?? ""));
      const mismatch = taxId?.kind === "cf" && !cfMatchesName(taxId.value, String(form.get("name") ?? ""));
      if (!taxId || mismatch) {
        setError(taxId ? CF_NAME_ERROR : TAX_ID_ERROR);
        return;
      }
    }
    setBusy(true);
    setError("");
    const body = isRegister
      ? {
          businessName: form.get("businessName"),
          taxId: form.get("taxId"),
          name: form.get("name"),
          email: form.get("email"),
          password: form.get("password"),
          acceptTerms: form.get("acceptTerms") === "on",
          website: form.get("website") ?? "",
          formToken,
          captchaToken: captchaToken ?? "",
        }
      : { email: form.get("email"), password: form.get("password") };
    try {
      const res = await fetch(isRegister ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Qualcosa è andato storto.");
        setCaptchaReset((value) => value + 1);
        setCaptchaToken(null);
        return;
      }
      router.push(isRegister ? "/dashboard/tessera" : redirectTo);
      router.refresh();
    } catch {
      setError("Connessione non riuscita. Riprova.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="panel space-y-4">
      {isRegister ? (
        <>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Nome dell&apos;attività</span>
            <input name="businessName" required minLength={2} maxLength={120} className="input" placeholder="Es. Bar Centrale" />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Partita IVA o codice fiscale</span>
            <input name="taxId" required maxLength={32} autoComplete="off" autoCapitalize="characters" spellCheck={false} className="input" />
            <span className="mt-1 block text-xs text-muted">
              La partita IVA viene verificata su VIES, il registro europeo. Se non sei iscritto, usa il codice
              fiscale del titolare: deve corrispondere al nome e cognome qui sotto.
            </span>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Nome e cognome</span>
            <input name="name" required minLength={2} maxLength={120} autoComplete="name" className="input" />
          </label>
        </>
      ) : null}
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Email</span>
        <input name="email" type="email" required autoComplete="email" className="input" />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Password</span>
        <input
          name="password"
          type="password"
          required
          minLength={isRegister ? 8 : 1}
          autoComplete={isRegister ? "new-password" : "current-password"}
          className="input"
        />
        {isRegister ? <span className="mt-1 block text-xs text-muted">Almeno 8 caratteri.</span> : null}
      </label>
      {!isRegister ? (
        <p className="text-right text-sm">
          <Link href="/password-dimenticata" className="text-cta underline">
            Password dimenticata?
          </Link>
        </p>
      ) : null}
      {isRegister ? (
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </div>
      ) : null}
      {isRegister ? (
        <label className="flex items-start gap-3 text-sm text-muted">
          <input type="checkbox" name="acceptTerms" required className="mt-1 size-4 shrink-0" />
          <span>
            Accetto i{" "}
            <a href="/termini" target="_blank" className="text-cta underline">
              Termini di servizio
            </a>{" "}
            e l&apos;
            <a href="/dpa" target="_blank" className="text-cta underline">
              Accordo sul trattamento dei dati
            </a>{" "}
            e ho letto l&apos;
            <a href="/privacy" target="_blank" className="text-cta underline">
              Informativa privacy
            </a>
            . Agisco per la mia attività.
          </span>
        </label>
      ) : null}
      {isRegister && captchaSiteKey ? (
        <TurnstileWidget siteKey={captchaSiteKey} action="register" resetKey={captchaReset} onTokenChange={setCaptchaToken} />
      ) : null}
      {error ? <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
      <button type="submit" disabled={busy} className="btn btn-primary w-full">
        {busy ? "Attendi…" : isRegister ? "Crea account" : "Accedi"}
      </button>
      <p className="text-center text-sm text-muted">
        {isRegister ? (
          <>
            Hai già un account? <Link href="/accedi" className="text-cta underline">Accedi</Link>
          </>
        ) : (
          <>
            Nuova attività? <Link href="/registrati" className="text-cta underline">Crea la tua tessera</Link>
          </>
        )}
      </p>
    </form>
  );
}
