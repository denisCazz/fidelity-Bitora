"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MailCheck } from "lucide-react";
import { postJson } from "@/components/account-login";

/** Primo passo: chiede il link via email. */
export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const result = await postJson("/api/auth/forgot-password", { email });
    setBusy(false);
    if (result.error) setError(result.error);
    else setSent(true);
  }

  if (sent) {
    return (
      <div className="panel space-y-3" role="status">
        <MailCheck className="size-8 text-cta" />
        <p className="text-lg font-semibold">Controlla la posta</p>
        <p className="text-sm text-muted">
          Se <strong className="break-all text-slate-900">{email}</strong> ha un account, tra poco arriva il link. Vale un&apos;ora.
          Non lo vedi? Guarda nello spam.
        </p>
        <button type="button" onClick={() => setSent(false)} className="text-sm text-cta underline">
          Usa un&apos;altra email
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="panel space-y-4">
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Email</span>
        <input type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      {error ? <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
      <button type="submit" disabled={busy} className="btn btn-primary w-full">
        {busy ? "Attendi…" : "Mandami il link"}
      </button>
      <p className="text-center text-sm text-muted">
        <Link href="/accedi" className="text-cta underline">
          Torna all&apos;accesso
        </Link>
      </p>
    </form>
  );
}

/** Secondo passo: la nuova password. Il token è dopo il # dell'indirizzo. */
export function NewPasswordForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [show, setShow] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    setBusy(true);
    setError("");
    const result = await postJson("/api/auth/reset-password", { token: window.location.hash.slice(1), password });
    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="panel space-y-4">
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Nuova password</span>
        <input name="password" type={show ? "text" : "password"} required minLength={8} maxLength={200} autoComplete="new-password" className="input" />
        <span className="mt-1 block text-xs text-muted">Almeno 8 caratteri.</span>
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4" checked={show} onChange={(e) => setShow(e.target.checked)} />
        Mostra la password
      </label>
      {error ? (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}{" "}
          <Link href="/password-dimenticata" className="underline">
            Chiedi un nuovo link
          </Link>
        </p>
      ) : null}
      <button type="submit" disabled={busy} className="btn btn-primary w-full">
        {busy ? "Salvo…" : "Salva ed entra"}
      </button>
    </form>
  );
}
