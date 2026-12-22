import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Check } from "lucide-react";
import { AuthForm } from "@/components/auth-form";
import { LegalFooter } from "@/components/legal-footer";
import { PublicHeader } from "@/components/public-header";
import { issueFormToken, turnstileSiteKey } from "@/lib/anti-spam";
import { currentUserId } from "@/lib/auth";
import { PRICE_LABEL, TRIAL_DAYS, VAT_NOTE, YEARLY_LABEL } from "@/lib/billing";

export const metadata: Metadata = {
  title: "Prova gratis",
  description: "Crea la tessera fedeltà digitale della tua attività: 14 giorni gratis, nessuna carta richiesta.",
  alternates: { canonical: "/registrati" },
};
export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  if (await currentUserId()) redirect("/dashboard");
  return (
    <>
      <PublicHeader current="negozi" />
      <main className="mx-auto grid max-w-4xl gap-8 px-4 py-12 md:grid-cols-[1fr_18rem]">
        <div>
          <p className="text-sm font-medium uppercase tracking-widest text-cta">Area negozi</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Crea la tessera della tua attività</h1>
          <p className="mt-2 mb-6 text-muted">Dopo la registrazione configuri grafica e regole, poi stampi il QR.</p>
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
