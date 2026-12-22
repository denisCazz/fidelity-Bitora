import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Check } from "lucide-react";
import { AccessSwitch } from "@/components/access-switch";
import { AccountLogin } from "@/components/account-login";
import { AuthForm } from "@/components/auth-form";
import { LegalFooter } from "@/components/legal-footer";
import { PublicHeader } from "@/components/public-header";
import { issueFormToken, turnstileSiteKey } from "@/lib/anti-spam";
import { currentUserId } from "@/lib/auth";
import { currentCustomer } from "@/lib/customer";
import { PRICE_LABEL, TRIAL_DAYS, VAT_NOTE, YEARLY_LABEL } from "@/lib/billing";

export const metadata: Metadata = {
  title: "Registrati",
  description: "Crea la tessera fedeltà digitale della tua attività: 14 giorni gratis, nessuna carta richiesta.",
  alternates: { canonical: "/registrati" },
};
export const dynamic = "force-dynamic";

export default async function RegisterPage({ searchParams }: PageProps<"/registrati">) {
  const { tipo } = await searchParams;
  return tipo === "cliente" ? <CustomerRegister /> : <BusinessRegister />;
}

/** I clienti si registrano con lo stesso codice via email dell'accesso. */
async function CustomerRegister() {
  if (await currentCustomer()) redirect("/tessere");
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-md space-y-6 px-4 py-10 sm:py-14">
        <AccessSwitch mode="register" active="cliente" />
        <div>
          <h1 className="title-section">Crea il tuo account</h1>
          <p className="mt-2 text-muted">È gratis e vale per tutti i negozi. Poi aggiungi le tessere inquadrando il QR in cassa.</p>
        </div>
        <AccountLogin intent="signup" formToken={issueFormToken()} captchaSiteKey={turnstileSiteKey()} />
        <p className="text-center text-sm text-muted">
          Hai già un account?{" "}
          <Link href="/tessere" className="text-cta underline">
            Accedi
          </Link>
        </p>
      </main>
      <LegalFooter />
    </>
  );
}

async function BusinessRegister() {
  if (await currentUserId()) redirect("/dashboard");
  return (
    <>
      <PublicHeader />
      <main className="mx-auto grid max-w-4xl gap-8 px-4 py-10 sm:py-14 md:grid-cols-[1fr_18rem]">
        <div className="space-y-6">
          <AccessSwitch mode="register" active="azienda" />
          <div>
            <h1 className="title-section">Crea la tessera della tua attività</h1>
            <p className="mt-2 text-muted">Dopo la registrazione configuri grafica e regole, poi stampi il QR.</p>
          </div>
          <AuthForm mode="register" formToken={issueFormToken()} captchaSiteKey={turnstileSiteKey()} />
        </div>
        <aside className="h-fit space-y-3 rounded-2xl bg-brand p-5 text-sm text-white">
          <p className="text-lg font-medium">{TRIAL_DAYS} giorni gratis</p>
          <p className="text-slate-300">
            Poi {PRICE_LABEL} al mese o {YEARLY_LABEL} all&apos;anno (2 mesi gratis), {VAT_NOTE}. Nessuna carta richiesta per la prova, disdici quando vuoi.
          </p>
          <ul className="space-y-2">
            {["Clienti illimitati", "Apple Wallet (Google Wallet in arrivo)", "Notifiche gratuite", "Staff e più sedi"].map((item) => (
              <li key={item} className="flex gap-2">
                <Check className="size-4 shrink-0 text-sky-300" />
                {item}
              </li>
            ))}
          </ul>
        </aside>
      </main>
      <LegalFooter />
    </>
  );
}
